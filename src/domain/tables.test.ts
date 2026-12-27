import { describe, expect, it } from "vitest";
import { canChangeTable, hasActiveOrders, summarizeSession } from "./tables";

describe("canChangeTable", () => {
  it("permite el ciclo normal de una mesa", () => {
    expect(canChangeTable("FREE", "OCCUPIED")).toBe(true);
    expect(canChangeTable("FREE", "RESERVED")).toBe(true);
    expect(canChangeTable("RESERVED", "OCCUPIED")).toBe(true);
    expect(canChangeTable("RESERVED", "FREE")).toBe(true);
    expect(canChangeTable("OCCUPIED", "FREE")).toBe(true);
  });

  it("no permite reservar una mesa ocupada ni repetir el estado", () => {
    expect(canChangeTable("OCCUPIED", "RESERVED")).toBe(false);
    expect(canChangeTable("FREE", "FREE")).toBe(false);
    expect(canChangeTable("OCCUPIED", "OCCUPIED")).toBe(false);
  });
});

describe("summarizeSession", () => {
  it("suma la cuenta sin los pedidos cancelados y cuenta los que siguen en curso", () => {
    const summary = summarizeSession([
      { status: "DELIVERED", total: 58000 },
      { status: "PREPARING", total: 29000 },
      { status: "READY", total: 8000 },
      { status: "CANCELLED", total: 31000 },
    ]);
    expect(summary).toEqual({ total: 95000, orderCount: 3, pending: 0, preparing: 1, ready: 1 });
  });

  it("una mesa sin pedidos tiene cuenta en cero", () => {
    expect(summarizeSession([])).toEqual({ total: 0, orderCount: 0, pending: 0, preparing: 0, ready: 0 });
  });
});

describe("hasActiveOrders", () => {
  it("detecta pedidos pendientes, en preparación o listos", () => {
    expect(hasActiveOrders([{ status: "DELIVERED" }, { status: "READY" }])).toBe(true);
    expect(hasActiveOrders([{ status: "DELIVERED" }, { status: "CANCELLED" }])).toBe(false);
  });
});
