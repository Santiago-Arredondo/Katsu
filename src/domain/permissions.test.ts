import { describe, expect, it } from "vitest";
import { can, canSetOrderStatus, PERMISSIONS } from "./permissions";

describe("permisos por rol", () => {
  it("el administrador tiene todos los permisos", () => {
    for (const p of PERMISSIONS) expect(can("ADMIN", p)).toBe(true);
  });

  it("sólo el administrador gestiona equipo, menú e insumos", () => {
    for (const role of ["CASHIER", "WAITER", "KITCHEN"] as const) {
      expect(can(role, "users:manage")).toBe(false);
      expect(can(role, "products:manage")).toBe(false);
      expect(can(role, "inventory:manage")).toBe(false);
      expect(can(role, "tables:manage")).toBe(false);
    }
  });

  it("cocina no crea pedidos pero sí registra movimientos de inventario", () => {
    expect(can("KITCHEN", "orders:create")).toBe(false);
    expect(can("KITCHEN", "inventory:move")).toBe(true);
  });

  it("caja y meseros atienden las mesas; cocina no las ve", () => {
    for (const role of ["CASHIER", "WAITER"] as const) {
      expect(can(role, "tables:view")).toBe(true);
      expect(can(role, "tables:operate")).toBe(true);
    }
    expect(can("KITCHEN", "tables:view")).toBe(false);
  });

  it("el mesero no ve inventario", () => {
    expect(can("WAITER", "inventory:view")).toBe(false);
    expect(can("WAITER", "orders:create")).toBe(true);
  });
});

describe("cambios de estado por rol", () => {
  it("cocina prepara pero no entrega ni cancela", () => {
    expect(canSetOrderStatus("KITCHEN", "PREPARING")).toBe(true);
    expect(canSetOrderStatus("KITCHEN", "READY")).toBe(true);
    expect(canSetOrderStatus("KITCHEN", "DELIVERED")).toBe(false);
    expect(canSetOrderStatus("KITCHEN", "CANCELLED")).toBe(false);
  });

  it("sólo caja y administración cancelan", () => {
    expect(canSetOrderStatus("CASHIER", "CANCELLED")).toBe(true);
    expect(canSetOrderStatus("ADMIN", "CANCELLED")).toBe(true);
    expect(canSetOrderStatus("WAITER", "CANCELLED")).toBe(false);
  });

  it("nadie puede devolver un pedido a pendiente", () => {
    for (const role of ["ADMIN", "CASHIER", "WAITER", "KITCHEN"] as const) {
      expect(canSetOrderStatus(role, "PENDING")).toBe(false);
    }
  });
});
