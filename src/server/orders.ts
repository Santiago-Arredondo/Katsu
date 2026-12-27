import "server-only";
import { db } from "@/lib/db";
import { startOfTodayBogota } from "@/lib/format";
import {
  calculateTotals,
  canTransition,
  findShortages,
  requiredIngredients,
} from "@/domain/orders";
import { canSetOrderStatus } from "@/domain/permissions";
import type { OrderStatus, Role } from "@/domain/types";
import type { OrderInput } from "@/lib/validation";
import { round3 } from "@/domain/units";
import { formatQuantity } from "@/lib/format";
import { toNumber } from "./decimal";
import { DomainError } from "./errors";
import { attachOrderToTable } from "./tables";

export async function createOrder(input: OrderInput, userId: string) {
  return db.$transaction(async (tx) => {
    const productIds = [...new Set(input.items.map((i) => i.productId))];
    const products = await tx.product.findMany({
      where: { id: { in: productIds }, active: true },
      include: { recipe: true },
    });
    const byId = new Map(products.map((p) => [p.id, p]));

    for (const item of input.items) {
      const product = byId.get(item.productId);
      if (!product) throw new DomainError("Uno de los productos ya no existe.");
      if (!product.available)
        throw new DomainError(`"${product.name}" no está disponible en este momento.`);
    }

    // Los precios se toman de la base de datos, nunca del cliente.
    const lines = input.items.map((item) => {
      const product = byId.get(item.productId)!;
      return { ...item, product, unitPrice: product.price };
    });

    const required = requiredIngredients(
      lines.map((l) => ({
        quantity: l.quantity,
        recipe: l.product.recipe.map((r) => ({
          ingredientId: r.ingredientId,
          quantity: toNumber(r.quantity),
        })),
      })),
    );
    for (const [id, qty] of required) required.set(id, round3(qty));
    const ingredients = await tx.ingredient.findMany({
      where: { id: { in: [...required.keys()] } },
    });
    const shortages = findShortages(
      required,
      new Map(ingredients.map((i) => [i.id, toNumber(i.stock)])),
    );
    if (shortages.length > 0) {
      const names = shortages.map((s) => {
        const ing = ingredients.find((i) => i.id === s.ingredientId);
        const missing = round3(s.required - s.available);
        return ing
          ? `${ing.name} (faltan ${formatQuantity(missing, ing.unit)})`
          : "Un insumo de la receta";
      });
      throw new DomainError(`Stock insuficiente: ${names.join(", ")}.`);
    }

    const totals = calculateTotals(lines, input.deliveryFee);

    // Pedido en mesa: se suma a la cuenta abierta de la mesa (o la abre).
    const table =
      input.type === "DINE_IN" && input.tableId ? await attachOrderToTable(tx, input.tableId) : null;

    const order = await tx.order.create({
      data: {
        type: input.type,
        paymentMethod: input.paymentMethod,
        tableNumber: table ? String(table.tableNumber) : undefined,
        tableSessionId: table?.sessionId,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        address: input.address,
        notes: input.notes,
        ...totals,
        createdById: userId,
        items: {
          create: lines.map((l) => ({
            productId: l.productId,
            productName: l.product.name,
            unitPrice: l.unitPrice,
            quantity: l.quantity,
            notes: l.notes || undefined,
          })),
        },
      },
    });

    for (const [ingredientId, qty] of required) {
      // Descuento condicional: si otro pedido consumió el stock entre la
      // lectura y la escritura, la actualización no aplica y se aborta.
      const updated = await tx.ingredient.updateMany({
        where: { id: ingredientId, stock: { gte: qty } },
        data: { stock: { decrement: qty } },
      });
      if (updated.count === 0) {
        throw new DomainError("El stock cambió mientras se creaba el pedido. Intenta de nuevo.");
      }
      const { stock } = await tx.ingredient.findUniqueOrThrow({
        where: { id: ingredientId },
        select: { stock: true },
      });
      await tx.inventoryMovement.create({
        data: {
          ingredientId,
          type: "SALE",
          quantity: -qty,
          stockAfter: stock,
          note: `Pedido #${order.number}`,
          userId,
          orderId: order.id,
        },
      });
    }

    return order;
  });
}

export async function changeOrderStatus(
  orderId: string,
  to: OrderStatus,
  user: { id: string; role: Role },
) {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) throw new DomainError("El pedido no existe.");
    if (!canTransition(order.status, to)) {
      throw new DomainError("Ese cambio de estado no es válido para este pedido.");
    }
    if (!canSetOrderStatus(user.role, to)) {
      throw new DomainError("Tu rol no puede realizar este cambio de estado.");
    }

    // Bloqueo optimista: sólo actualiza si nadie cambió el estado antes.
    const updated = await tx.order.updateMany({
      where: { id: orderId, status: order.status },
      data: { status: to },
    });
    if (updated.count === 0) {
      throw new DomainError("El pedido fue actualizado por otra persona. Recarga la página.");
    }

    if (to === "CANCELLED") {
      const sales = await tx.inventoryMovement.findMany({
        where: { orderId, type: "SALE" },
      });
      for (const sale of sales) {
        const ingredient = await tx.ingredient.update({
          where: { id: sale.ingredientId },
          data: { stock: { increment: sale.quantity.negated() } },
        });
        await tx.inventoryMovement.create({
          data: {
            ingredientId: sale.ingredientId,
            type: "SALE_REVERSAL",
            quantity: sale.quantity.negated(),
            stockAfter: ingredient.stock,
            note: `Cancelación pedido #${order.number}`,
            userId: user.id,
            orderId,
          },
        });
      }
    }
  });
}

const PAGE_SIZE = 20;

export async function listOrders(filter: { status?: OrderStatus; page: number }) {
  const where = filter.status ? { status: filter.status } : {};
  const [orders, total] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (filter.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { _count: { select: { items: true } } },
    }),
    db.order.count({ where }),
  ]);
  return { orders, total, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export function getOrder(id: string) {
  return db.order.findUnique({
    where: { id },
    include: {
      items: true,
      createdBy: { select: { name: true } },
      tableSession: { select: { tableId: true } },
    },
  });
}

/** Pedidos en curso para cocina, con los minutos transcurridos desde su creación. */
export async function listKitchenOrders() {
  const orders = await db.order.findMany({
    where: { status: { in: ["PENDING", "PREPARING", "READY"] } },
    orderBy: { createdAt: "asc" },
    include: { items: true },
  });
  const now = Date.now();
  return orders.map((o) => ({
    ...o,
    elapsedMinutes: Math.floor((now - o.createdAt.getTime()) / 60_000),
  }));
}

export async function getDashboardStats() {
  const since = startOfTodayBogota();
  const [sales, active, lowStock, topItems] = await Promise.all([
    db.order.aggregate({
      where: { createdAt: { gte: since }, status: { not: "CANCELLED" } },
      _sum: { total: true },
      _count: true,
    }),
    db.order.groupBy({
      by: ["status"],
      where: { status: { in: ["PENDING", "PREPARING", "READY"] } },
      _count: true,
    }),
    db.ingredient.findMany({
      where: { active: true, stock: { lte: db.ingredient.fields.minStock } },
      orderBy: { name: "asc" },
    }),
    db.orderItem.groupBy({
      by: ["productName"],
      where: { order: { createdAt: { gte: since }, status: { not: "CANCELLED" } } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
  ]);

  const count = (s: OrderStatus) => active.find((a) => a.status === s)?._count ?? 0;
  const ordersToday = sales._count;
  const revenueToday = sales._sum.total ?? 0;
  return {
    revenueToday,
    ordersToday,
    averageTicket: ordersToday ? Math.round(revenueToday / ordersToday) : 0,
    pending: count("PENDING"),
    preparing: count("PREPARING"),
    ready: count("READY"),
    lowStock: lowStock.map((i) => ({
      id: i.id,
      name: i.name,
      unit: i.unit,
      stock: toNumber(i.stock),
      minStock: toNumber(i.minStock),
    })),
    topItems: topItems.map((t) => ({ name: t.productName, quantity: t._sum.quantity ?? 0 })),
  };
}
