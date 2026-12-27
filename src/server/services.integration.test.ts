/**
 * Pruebas de integración de la capa de servicios contra PostgreSQL real
 * (TEST_DATABASE_URL, preparada en test/global-setup.ts).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { orderSchema, type OrderInput } from "@/lib/validation";
import { DomainError } from "./errors";
import { registerMovement } from "./inventory";
import { changeOrderStatus, createOrder } from "./orders";
import { attachOrderToTable, changeTableStatus, createTable, getFloor, getTableDetail, setTableActive } from "./tables";
import { createUser, updateUser } from "./users";

let adminId: string;
let rice: string;
let salmon: string;
let roll: string;

async function resetDatabase() {
  // RESTART IDENTITY reinicia la secuencia del número de pedido.
  await db.$executeRawUnsafe(
    'TRUNCATE "InventoryMovement", "OrderItem", "Order", "TableSession", "DiningTable", "RecipeItem", "Product", "Category", "Ingredient", "User" RESTART IDENTITY CASCADE',
  );
}

beforeEach(async () => {
  await resetDatabase();
  adminId = (
    await createUser({ name: "Admin", email: "admin@test.co", role: "ADMIN", password: "clave1234" })
  ).id;
  rice = (await db.ingredient.create({ data: { name: "Arroz", unit: "GRAM", stock: 1000, minStock: 100, unitCost: 8 } })).id;
  salmon = (await db.ingredient.create({ data: { name: "Salmón", unit: "GRAM", stock: 200, minStock: 50, unitCost: 75 } })).id;
  const category = await db.category.create({ data: { name: "Rolls" } });
  roll = (
    await db.product.create({
      data: {
        name: "Philadelphia",
        price: 29000,
        categoryId: category.id,
        recipe: {
          create: [
            { ingredientId: rice, quantity: 150 },
            { ingredientId: salmon, quantity: 60 },
          ],
        },
      },
    })
  ).id;
});

// Se construye con el mismo esquema que usa la Server Action.
const takeaway = (quantity: number): OrderInput =>
  orderSchema.parse({ type: "TAKEAWAY", paymentMethod: "CASH", items: [{ productId: roll, quantity }] });

const stockOf = async (id: string) =>
  (await db.ingredient.findUniqueOrThrow({ where: { id } })).stock.toNumber();

describe("createOrder", () => {
  it("cobra con el precio de la base de datos y descuenta los insumos", async () => {
    const order = await createOrder(takeaway(2), adminId);

    expect(order.number).toBe(1);
    expect(order.total).toBe(58000);
    expect(await stockOf(rice)).toBe(700);
    expect(await stockOf(salmon)).toBe(80);

    const movements = await db.inventoryMovement.findMany({ where: { orderId: order.id } });
    expect(movements).toHaveLength(2);
    expect(movements.every((m) => m.type === "SALE" && m.quantity.isNegative())).toBe(true);
  });

  it("numera los pedidos de forma consecutiva", async () => {
    await createOrder(takeaway(1), adminId);
    const second = await createOrder(takeaway(1), adminId);
    expect(second.number).toBe(2);
  });

  it("rechaza el pedido si no alcanza el stock y no modifica nada", async () => {
    // 4 rolls necesitan 240 g de salmón y sólo hay 200 g.
    await expect(createOrder(takeaway(4), adminId)).rejects.toThrow(/Stock insuficiente: Salmón/);
    expect(await stockOf(salmon)).toBe(200);
    expect(await db.order.count()).toBe(0);
  });

  it("dos ventas simultáneas no pueden consumir el mismo stock", async () => {
    // Hay salmón para 3 rolls (200 g / 60 g). Dos cajas venden 2 cada una a la vez.
    const results = await Promise.allSettled([
      createOrder(takeaway(2), adminId),
      createOrder(takeaway(2), adminId),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await stockOf(salmon)).toBe(80);
    expect(await db.order.count()).toBe(1);
  });

  it("rechaza productos agotados", async () => {
    await db.product.update({ where: { id: roll }, data: { available: false } });
    await expect(createOrder(takeaway(1), adminId)).rejects.toBeInstanceOf(DomainError);
  });
});

describe("changeOrderStatus", () => {
  it("al cancelar devuelve los insumos al inventario", async () => {
    const order = await createOrder(takeaway(2), adminId);
    await changeOrderStatus(order.id, "CANCELLED", { id: adminId, role: "ADMIN" });

    expect(await stockOf(rice)).toBe(1000);
    expect(await stockOf(salmon)).toBe(200);
    const reversals = await db.inventoryMovement.count({ where: { orderId: order.id, type: "SALE_REVERSAL" } });
    expect(reversals).toBe(2);
  });

  it("valida el flujo de estados y el rol", async () => {
    const order = await createOrder(takeaway(1), adminId);
    const kitchen = { id: adminId, role: "KITCHEN" as const };

    await expect(changeOrderStatus(order.id, "DELIVERED", kitchen)).rejects.toThrow(/no es válido/);
    await expect(changeOrderStatus(order.id, "CANCELLED", kitchen)).rejects.toThrow(/rol/);

    await changeOrderStatus(order.id, "PREPARING", kitchen);
    await changeOrderStatus(order.id, "READY", kitchen);
    await changeOrderStatus(order.id, "DELIVERED", { id: adminId, role: "WAITER" });
    await expect(
      changeOrderStatus(order.id, "CANCELLED", { id: adminId, role: "ADMIN" }),
    ).rejects.toThrow(/no es válido/);
  });
});

describe("recetas con fracciones", () => {
  it("descuenta media lámina de nori por temaki", async () => {
    const nori = (
      await db.ingredient.create({ data: { name: "Nori", unit: "UNIT", stock: 3, minStock: 1, unitCost: 450 } })
    ).id;
    const category = await db.category.findFirstOrThrow();
    const temaki = await db.product.create({
      data: {
        name: "Temaki",
        price: 15000,
        categoryId: category.id,
        recipe: { create: [{ ingredientId: nori, quantity: 0.5 }] },
      },
    });
    const order = (quantity: number) =>
      orderSchema.parse({ type: "TAKEAWAY", paymentMethod: "CASH", items: [{ productId: temaki.id, quantity }] });

    await createOrder(order(5), adminId); // 2,5 láminas
    expect(await stockOf(nori)).toBe(0.5);
    await expect(createOrder(order(2), adminId)).rejects.toThrow(/Nori \(faltan 0,5 und\)/);
  });
});

describe("registerMovement", () => {
  it("una compra en kilos suma gramos y recalcula el costo promedio ponderado", async () => {
    // 200 g a $75/g + 0,2 kg a $85.000/kg → 400 g a $80/g.
    await registerMovement(salmon, { type: "PURCHASE", quantity: 0.2, inputUnit: "kg", unitCost: 85000 }, adminId);
    const ingredient = await db.ingredient.findUniqueOrThrow({ where: { id: salmon } });
    expect(ingredient.stock.toNumber()).toBe(400);
    expect(ingredient.unitCost).toBeCloseTo(80);
  });

  it("acepta libras y la presentación de compra del insumo", async () => {
    await registerMovement(rice, { type: "PURCHASE", quantity: 2, inputUnit: "lb" }, adminId);
    expect(await stockOf(rice)).toBe(2000);

    await db.ingredient.update({
      where: { id: rice },
      data: { presentationName: "Bulto 25 kg", presentationSize: 25000 },
    });
    await registerMovement(rice, { type: "PURCHASE", quantity: 1, inputUnit: "presentacion" }, adminId);
    expect(await stockOf(rice)).toBe(27000);
  });

  it("rechaza unidades que no corresponden al insumo", async () => {
    await expect(
      registerMovement(rice, { type: "PURCHASE", quantity: 1, inputUnit: "l" }, adminId),
    ).rejects.toThrow(/unidad no aplica/);
  });

  it("un ajuste deja el stock en el conteo físico", async () => {
    await registerMovement(rice, { type: "ADJUSTMENT", quantity: 0.85, inputUnit: "kg" }, adminId);
    expect(await stockOf(rice)).toBe(850);
    const movement = await db.inventoryMovement.findFirstOrThrow({ where: { ingredientId: rice } });
    expect(movement.quantity.toNumber()).toBe(-150);
    expect(movement.stockAfter.toNumber()).toBe(850);
  });

  it("no permite que una merma deje el stock negativo", async () => {
    await expect(
      registerMovement(salmon, { type: "WASTE", quantity: 500, inputUnit: "g" }, adminId),
    ).rejects.toThrow(/No hay suficiente stock/);
    expect(await stockOf(salmon)).toBe(200);
  });
});

describe("updateUser", () => {
  it("impide quitar el último administrador activo", async () => {
    const other = await createUser({ name: "Caja", email: "caja@test.co", role: "CASHIER", password: "clave1234" });
    await expect(
      updateUser(adminId, { name: "Admin", email: "admin@test.co", role: "CASHIER", active: true }, other.id),
    ).rejects.toThrow(/al menos un administrador/);
  });

  it("impide que un usuario se desactive a sí mismo", async () => {
    await expect(
      updateUser(adminId, { name: "Admin", email: "admin@test.co", role: "ADMIN", active: false }, adminId),
    ).rejects.toThrow(/propio rol/);
  });
});

describe("mesas", () => {
  const dineIn = (tableId: string, quantity = 1): OrderInput =>
    orderSchema.parse({ type: "DINE_IN", paymentMethod: "CASH", tableId, items: [{ productId: roll, quantity }] });
  const deliver = async (orderId: string) => {
    const admin = { id: adminId, role: "ADMIN" as const };
    for (const s of ["PREPARING", "READY", "DELIVERED"] as const) await changeOrderStatus(orderId, s, admin);
  };
  const tableOf = (id: string) => db.diningTable.findUniqueOrThrow({ where: { id } });

  it("el primer pedido ocupa la mesa y los siguientes se suman a la misma cuenta", async () => {
    const table = await createTable({ number: 4, seats: 4 });
    const first = await createOrder(dineIn(table.id), adminId);
    const second = await createOrder(dineIn(table.id, 2), adminId);

    expect((await tableOf(table.id)).status).toBe("OCCUPIED");
    expect(first.tableNumber).toBe("4");
    expect(second.tableSessionId).toBe(first.tableSessionId);

    const detail = await getTableDetail(table.id);
    expect(detail?.orders).toHaveLength(2);
    expect(detail?.summary.total).toBe(87000);
  });

  it("no se libera con pedidos sin entregar; al liberarla se cierra la cuenta", async () => {
    const table = await createTable({ number: 1, seats: 2 });
    const order = await createOrder(dineIn(table.id), adminId);

    await expect(changeTableStatus({ tableId: table.id, from: "OCCUPIED", to: "FREE" })).rejects.toThrow(
      /pedidos sin entregar/,
    );
    expect((await tableOf(table.id)).status).toBe("OCCUPIED");

    await deliver(order.id);
    await changeTableStatus({ tableId: table.id, from: "OCCUPIED", to: "FREE" });
    expect((await tableOf(table.id)).status).toBe("FREE");
    expect(await db.tableSession.count({ where: { tableId: table.id, closedAt: null } })).toBe(0);

    // La siguiente visita abre una cuenta nueva, que empieza en cero.
    const next = await createOrder(dineIn(table.id), adminId);
    expect(next.tableSessionId).not.toBe(order.tableSessionId);
    expect((await getTableDetail(table.id))?.summary.total).toBe(29000);
  });

  it("los pedidos cancelados no bloquean ni suman en la cuenta", async () => {
    const table = await createTable({ number: 2, seats: 4 });
    const order = await createOrder(dineIn(table.id), adminId);
    await changeOrderStatus(order.id, "CANCELLED", { id: adminId, role: "ADMIN" });

    expect((await getTableDetail(table.id))?.summary.total).toBe(0);
    await changeTableStatus({ tableId: table.id, from: "OCCUPIED", to: "FREE" });
    expect((await tableOf(table.id)).status).toBe("FREE");
  });

  it("reservar, y al llegar la reserva el pedido ocupa la mesa y borra la nota", async () => {
    const table = await createTable({ number: 6, seats: 6 });
    await changeTableStatus({ tableId: table.id, from: "FREE", to: "RESERVED", reservationNote: "Laura · 8 p. m." });
    expect((await tableOf(table.id)).reservationNote).toBe("Laura · 8 p. m.");

    await createOrder(dineIn(table.id), adminId);
    const after = await tableOf(table.id);
    expect(after.status).toBe("OCCUPIED");
    expect(after.reservationNote).toBeNull();
  });

  it("rechaza el cambio si otra persona ya cambió la mesa", async () => {
    const table = await createTable({ number: 3, seats: 4 });
    await changeTableStatus({ tableId: table.id, from: "FREE", to: "OCCUPIED" });
    // Otro mesero, con la pantalla desactualizada, intenta reservarla.
    await expect(
      changeTableStatus({ tableId: table.id, from: "FREE", to: "RESERVED", reservationNote: "Juan" }),
    ).rejects.toThrow(/otra persona/);
    await expect(changeTableStatus({ tableId: table.id, from: "OCCUPIED", to: "RESERVED", reservationNote: "x" })).rejects.toThrow(
      /no es válido/,
    );
  });

  it("dos pedidos simultáneos en una mesa libre comparten una sola cuenta", async () => {
    const table = await createTable({ number: 8, seats: 4 });
    const [a, b] = await Promise.all([createOrder(dineIn(table.id), adminId), createOrder(dineIn(table.id), adminId)]);
    expect(a.tableSessionId).toBe(b.tableSessionId);
    expect(await db.tableSession.count({ where: { tableId: table.id } })).toBe(1);
  });

  it("si el pedido falla por stock, la mesa sigue libre", async () => {
    const table = await createTable({ number: 9, seats: 4 });
    await expect(createOrder(dineIn(table.id, 4), adminId)).rejects.toThrow(/Stock insuficiente/);
    expect((await tableOf(table.id)).status).toBe("FREE");
    expect(await db.tableSession.count()).toBe(0);
  });

  it("no se pide en mesas desactivadas ni se desactiva una mesa ocupada", async () => {
    const table = await createTable({ number: 10, seats: 4 });
    const other = await createTable({ number: 11, seats: 4 });
    await setTableActive(table.id, false);
    await expect(createOrder(dineIn(table.id), adminId)).rejects.toThrow(/desactivada/);

    await createOrder(dineIn(other.id), adminId);
    await expect(setTableActive(other.id, false)).rejects.toThrow(/mesa libre/);
    expect((await getFloor()).map((t) => t.number)).toEqual([11]);
  });

  it("un número de mesa repetido se rechaza", async () => {
    await createTable({ number: 5, seats: 4 });
    await expect(createTable({ number: 5, seats: 2 })).rejects.toThrow();
  });

  it("attachOrderToTable rechaza mesas inexistentes", async () => {
    await expect(db.$transaction((tx) => attachOrderToTable(tx, "no-existe"))).rejects.toThrow(DomainError);
  });
});
