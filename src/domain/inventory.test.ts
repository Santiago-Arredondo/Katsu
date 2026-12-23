import { describe, expect, it } from "vitest";
import { inventoryValue, isLowStock, movementDelta } from "./inventory";

describe("movementDelta", () => {
  it("una compra suma al stock", () => {
    expect(movementDelta("PURCHASE", 500, 1000)).toBe(500);
  });

  it("una merma resta del stock", () => {
    expect(movementDelta("WASTE", 200, 1000)).toBe(-200);
  });

  it("un ajuste lleva el stock al conteo físico", () => {
    expect(movementDelta("ADJUSTMENT", 800, 1000)).toBe(-200);
    expect(movementDelta("ADJUSTMENT", 1200, 1000)).toBe(200);
    expect(movementDelta("ADJUSTMENT", 0, 1000)).toBe(-1000);
  });
});

describe("isLowStock", () => {
  it("alerta cuando el stock llega al mínimo", () => {
    expect(isLowStock({ stock: 100, minStock: 100 })).toBe(true);
    expect(isLowStock({ stock: 99, minStock: 100 })).toBe(true);
    expect(isLowStock({ stock: 101, minStock: 100 })).toBe(false);
  });
});

describe("inventoryValue", () => {
  it("valora stock × costo y redondea al peso", () => {
    expect(
      inventoryValue([
        { stock: 1000, unitCost: 75 },
        { stock: 3, unitCost: 0.5 },
      ]),
    ).toBe(75002);
  });
});
