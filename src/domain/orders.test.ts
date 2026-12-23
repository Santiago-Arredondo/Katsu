import { describe, expect, it } from "vitest";
import {
  calculateTotals,
  canTransition,
  findShortages,
  isActiveStatus,
  nextStatuses,
  requiredIngredients,
} from "./orders";

describe("flujo de estados del pedido", () => {
  it("sigue el orden pendiente → preparación → listo → entregado", () => {
    expect(canTransition("PENDING", "PREPARING")).toBe(true);
    expect(canTransition("PREPARING", "READY")).toBe(true);
    expect(canTransition("READY", "DELIVERED")).toBe(true);
  });

  it("no permite saltarse pasos ni retroceder", () => {
    expect(canTransition("PENDING", "READY")).toBe(false);
    expect(canTransition("PENDING", "DELIVERED")).toBe(false);
    expect(canTransition("READY", "PREPARING")).toBe(false);
  });

  it("permite cancelar mientras el pedido está en curso", () => {
    for (const s of ["PENDING", "PREPARING", "READY"] as const) {
      expect(canTransition(s, "CANCELLED")).toBe(true);
    }
  });

  it("los estados finales no tienen salida", () => {
    expect(nextStatuses("DELIVERED")).toEqual([]);
    expect(nextStatuses("CANCELLED")).toEqual([]);
    expect(isActiveStatus("DELIVERED")).toBe(false);
    expect(isActiveStatus("PREPARING")).toBe(true);
  });
});

describe("calculateTotals", () => {
  it("suma líneas y domicilio", () => {
    const totals = calculateTotals(
      [
        { unitPrice: 34000, quantity: 2 },
        { unitPrice: 5000, quantity: 1 },
      ],
      4000,
    );
    expect(totals).toEqual({ subtotal: 73000, deliveryFee: 4000, total: 77000 });
  });

  it("un pedido vacío vale cero", () => {
    expect(calculateTotals([])).toEqual({ subtotal: 0, deliveryFee: 0, total: 0 });
  });
});

describe("requiredIngredients", () => {
  it("multiplica la receta por la cantidad y acumula insumos compartidos", () => {
    const required = requiredIngredients([
      { quantity: 2, recipe: [{ ingredientId: "arroz", quantity: 150 }, { ingredientId: "nori", quantity: 1 }] },
      { quantity: 1, recipe: [{ ingredientId: "arroz", quantity: 200 }] },
    ]);
    expect(Object.fromEntries(required)).toEqual({ arroz: 500, nori: 2 });
  });

  it("productos sin receta no requieren insumos", () => {
    expect(requiredIngredients([{ quantity: 3, recipe: [] }]).size).toBe(0);
  });
});

describe("findShortages", () => {
  it("reporta sólo los insumos sin stock suficiente", () => {
    const shortages = findShortages(
      new Map([
        ["arroz", 500],
        ["nori", 2],
        ["salmon", 100],
      ]),
      new Map([
        ["arroz", 1000],
        ["nori", 1],
      ]),
    );
    expect(shortages).toEqual([
      { ingredientId: "nori", required: 2, available: 1 },
      { ingredientId: "salmon", required: 100, available: 0 },
    ]);
  });

  it("el stock exacto alcanza", () => {
    expect(findShortages(new Map([["arroz", 500]]), new Map([["arroz", 500]]))).toEqual([]);
  });
});
