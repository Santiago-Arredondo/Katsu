import type { OrderStatus, TableStatus } from "./types";

/**
 * Cambios de estado manuales de una mesa:
 *  - Libre → Ocupada (llegan clientes) o Reservada.
 *  - Reservada → Ocupada (llegó la reserva) o Libre (se cancela).
 *  - Ocupada → Libre (se cierra la cuenta y la mesa queda disponible).
 * Crear un pedido en una mesa libre o reservada también la ocupa.
 */
const TABLE_TRANSITIONS: Record<TableStatus, readonly TableStatus[]> = {
  FREE: ["OCCUPIED", "RESERVED"],
  RESERVED: ["OCCUPIED", "FREE"],
  OCCUPIED: ["FREE"],
};

export function canChangeTable(from: TableStatus, to: TableStatus): boolean {
  return TABLE_TRANSITIONS[from].includes(to);
}

export function nextTableStatuses(from: TableStatus): readonly TableStatus[] {
  return TABLE_TRANSITIONS[from];
}

const ACTIVE: readonly OrderStatus[] = ["PENDING", "PREPARING", "READY"];

export type SessionSummary = {
  total: number;
  orderCount: number;
  /** Pedidos que aún no se han entregado (cocina o por llevar a la mesa). */
  pending: number;
  preparing: number;
  ready: number;
};

/** Resume la cuenta de una mesa: total consumido y pedidos en curso. Ignora los cancelados. */
export function summarizeSession(orders: { status: OrderStatus; total: number }[]): SessionSummary {
  const valid = orders.filter((o) => o.status !== "CANCELLED");
  const count = (s: OrderStatus) => valid.filter((o) => o.status === s).length;
  return {
    total: valid.reduce((sum, o) => sum + o.total, 0),
    orderCount: valid.length,
    pending: count("PENDING"),
    preparing: count("PREPARING"),
    ready: count("READY"),
  };
}

/** Una mesa sólo se libera cuando ya no tiene pedidos en cocina ni por entregar. */
export function hasActiveOrders(orders: { status: OrderStatus }[]): boolean {
  return orders.some((o) => ACTIVE.includes(o.status));
}
