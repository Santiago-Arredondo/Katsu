import type { MovementType } from "./types";

export function isLowStock(i: { stock: number; minStock: number }): boolean {
  return i.stock <= i.minStock;
}

/** Valor del inventario en COP, redondeado al peso. */
export function inventoryValue(
  items: readonly { stock: number; unitCost: number }[],
): number {
  return Math.round(items.reduce((sum, i) => sum + i.stock * i.unitCost, 0));
}

/** Movimientos que el personal registra manualmente (los demás son automáticos). */
export const MANUAL_MOVEMENT_TYPES = ["PURCHASE", "WASTE", "ADJUSTMENT"] as const;
export type ManualMovementType = (typeof MANUAL_MOVEMENT_TYPES)[number];

/**
 * Convierte la cantidad que digita el usuario en el cambio de stock (delta).
 * - Compra: suma la cantidad.
 * - Merma: resta la cantidad.
 * - Ajuste: la cantidad es el conteo físico; el delta es la diferencia.
 */
export function movementDelta(
  type: ManualMovementType,
  quantity: number,
  currentStock: number,
): number {
  switch (type) {
    case "PURCHASE":
      return quantity;
    case "WASTE":
      return -quantity;
    case "ADJUSTMENT":
      return quantity - currentStock;
  }
}

export function isManualMovement(type: MovementType): type is ManualMovementType {
  return (MANUAL_MOVEMENT_TYPES as readonly string[]).includes(type);
}
