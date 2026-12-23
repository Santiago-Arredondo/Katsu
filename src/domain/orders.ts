import type { OrderStatus } from "./types";

/** Flujo de estados de un pedido. Los estados finales no tienen salida. */
const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

export function nextStatuses(from: OrderStatus): readonly OrderStatus[] {
  return TRANSITIONS[from];
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function isActiveStatus(status: OrderStatus): boolean {
  return status === "PENDING" || status === "PREPARING" || status === "READY";
}

export interface PricedLine {
  unitPrice: number;
  quantity: number;
}

export function calculateTotals(lines: readonly PricedLine[], deliveryFee = 0) {
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  return { subtotal, deliveryFee, total: subtotal + deliveryFee };
}

export interface RecipeLine {
  ingredientId: string;
  quantity: number;
}

/**
 * Suma los insumos que necesita un pedido a partir de la receta de cada
 * producto. Devuelve un mapa ingrediente → cantidad total requerida.
 */
export function requiredIngredients(
  lines: readonly { quantity: number; recipe: readonly RecipeLine[] }[],
): Map<string, number> {
  const required = new Map<string, number>();
  for (const line of lines) {
    for (const r of line.recipe) {
      required.set(
        r.ingredientId,
        (required.get(r.ingredientId) ?? 0) + r.quantity * line.quantity,
      );
    }
  }
  return required;
}

export interface Shortage {
  ingredientId: string;
  required: number;
  available: number;
}

/** Insumos cuyo stock no alcanza para cubrir lo requerido. */
export function findShortages(
  required: ReadonlyMap<string, number>,
  stock: ReadonlyMap<string, number>,
): Shortage[] {
  const shortages: Shortage[] = [];
  for (const [ingredientId, qty] of required) {
    const available = stock.get(ingredientId) ?? 0;
    if (available < qty) shortages.push({ ingredientId, required: qty, available });
  }
  return shortages;
}
