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
import { createUser, updateUser } from "./users";

let adminId: string;
let rice: string;
let salmon: string;
let roll: string;

async function resetDatabase() {
  // RESTART IDENTITY reinicia la secuencia del número de pedido.
  await db.$executeRawUnsafe(
    'TRUNCATE "InventoryMovement", "OrderItem", "Order", "RecipeItem", "Product", "Category", "Ingredient", "User" RESTART IDENTITY CASCADE',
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
