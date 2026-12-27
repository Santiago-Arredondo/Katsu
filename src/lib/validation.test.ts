import { describe, expect, it } from "vitest";
import {
  changePasswordSchema,
  orderSchema,
  productSchema,
  userCreateSchema,
} from "./validation";
import { startOfTodayBogota } from "./format";

const item = { productId: "p1", quantity: 1 };

describe("orderSchema", () => {
  it("exige mesa en pedidos de mesa", () => {
    const r = orderSchema.safeParse({ type: "DINE_IN", paymentMethod: "CASH", items: [item] });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["tableId"]);
  });

  it("exige cliente, teléfono y dirección en domicilios", () => {
    const r = orderSchema.safeParse({ type: "DELIVERY", paymentMethod: "CARD", items: [item] });
    expect(r.success).toBe(false);
    const paths = r.error?.issues.map((i) => i.path[0]);
    expect(paths).toEqual(expect.arrayContaining(["customerName", "customerPhone", "address"]));
  });

  it("ignora el valor de domicilio si el pedido no es a domicilio", () => {
    const r = orderSchema.parse({
      type: "TAKEAWAY",
      paymentMethod: "CASH",
      deliveryFee: "5000",
      items: [item],
    });
    expect(r.deliveryFee).toBe(0);
  });

  it("rechaza pedidos vacíos y cantidades inválidas", () => {
    expect(orderSchema.safeParse({ type: "TAKEAWAY", paymentMethod: "CASH", items: [] }).success).toBe(false);
    expect(
      orderSchema.safeParse({
        type: "TAKEAWAY",
        paymentMethod: "CASH",
        items: [{ productId: "p1", quantity: 0 }],
      }).success,
    ).toBe(false);
  });

  it("convierte campos vacíos en undefined", () => {
    const r = orderSchema.parse({
      type: "DINE_IN",
      paymentMethod: "CASH",
      tableId: "mesa-4",
      notes: "   ",
      items: [item],
    });
    expect(r.notes).toBeUndefined();
    expect(r.tableId).toBe("mesa-4");
  });

  it("descarta la mesa si el pedido no es en mesa", () => {
    const r = orderSchema.parse({ type: "TAKEAWAY", paymentMethod: "CASH", tableId: "mesa-4", items: [item] });
    expect(r.tableId).toBeUndefined();
  });
});

describe("productSchema", () => {
  const base = { name: "Katsu Roll", price: "34000", categoryId: "c1" };

  it("interpreta la receta enviada como JSON y el checkbox", () => {
    const r = productSchema.parse({
      ...base,
      available: "on",
      recipe: JSON.stringify([{ ingredientId: "i1", quantity: 150 }]),
    });
    expect(r.price).toBe(34000);
    expect(r.available).toBe(true);
    expect(r.recipe).toEqual([{ ingredientId: "i1", quantity: 150 }]);
  });

  it("checkbox ausente significa no disponible", () => {
    expect(productSchema.parse(base).available).toBe(false);
  });

  it("rechaza insumos repetidos y precios negativos", () => {
    const dup = JSON.stringify([
      { ingredientId: "i1", quantity: 1 },
      { ingredientId: "i1", quantity: 2 },
    ]);
    expect(productSchema.safeParse({ ...base, recipe: dup }).success).toBe(false);
    expect(productSchema.safeParse({ ...base, price: "-1" }).success).toBe(false);
  });
});

describe("usuarios", () => {
  it("normaliza el correo y valida la contraseña", () => {
    const ok = userCreateSchema.parse({
      name: "Ana",
      email: "  Ana@Katsu.CO ",
      role: "CASHIER",
      password: "sushi2026",
    });
    expect(ok.email).toBe("ana@katsu.co");
    expect(
      userCreateSchema.safeParse({ name: "Ana", email: "ana@katsu.co", role: "CASHIER", password: "solotexto" })
        .success,
    ).toBe(false);
  });

  it("la confirmación debe coincidir", () => {
    const r = changePasswordSchema.safeParse({
      currentPassword: "x",
      newPassword: "nueva2026",
      confirmPassword: "otra2026",
    });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["confirmPassword"]);
  });
});

describe("startOfTodayBogota", () => {
  it("usa la medianoche de Bogotá (UTC-5)", () => {
    // 2026-12-22 02:00 UTC = 21 de diciembre 21:00 en Bogotá.
    expect(startOfTodayBogota(new Date("2026-12-22T02:00:00Z")).toISOString()).toBe(
      "2026-12-21T05:00:00.000Z",
    );
    expect(startOfTodayBogota(new Date("2026-12-22T15:00:00Z")).toISOString()).toBe(
      "2026-12-22T05:00:00.000Z",
    );
  });
});
