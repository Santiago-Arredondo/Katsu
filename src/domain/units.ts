import type { Unit } from "./types";

/**
 * Unidades de medida. Cada insumo guarda sus cantidades en una unidad base
 * (g, ml o und), y el personal puede registrar compras y conteos en las
 * unidades con que realmente trabaja: kilos, libras, litros, galones o la
 * presentación del proveedor ("Paquete x 50", "Bulto 25 kg"…).
 */

/** Unidad en la que se escribe una cantidad y su factor a la unidad base. */
export type InputUnit = { key: string; label: string; factor: number };

const STANDARD_UNITS: Record<Unit, readonly InputUnit[]> = {
  GRAM: [
    { key: "g", label: "g", factor: 1 },
    { key: "kg", label: "kg", factor: 1000 },
    // En Colombia la libra comercial equivale a 500 g.
    { key: "lb", label: "lb (500 g)", factor: 500 },
  ],
  MILLILITER: [
    { key: "ml", label: "ml", factor: 1 },
    { key: "l", label: "L", factor: 1000 },
    { key: "gal", label: "galón (3.785 ml)", factor: 3785 },
  ],
  UNIT: [{ key: "und", label: "und", factor: 1 }],
};

/**
 * Unidad "principal" para mostrar stock mínimo y costos: el kilo y el litro
 * son más naturales que el gramo o el mililitro para comprar y presupuestar.
 */
export const MAIN_UNIT: Record<Unit, InputUnit> = {
  GRAM: STANDARD_UNITS.GRAM[1],
  MILLILITER: STANDARD_UNITS.MILLILITER[1],
  UNIT: STANDARD_UNITS.UNIT[0],
};

export const BASE_UNIT: Record<Unit, InputUnit> = {
  GRAM: STANDARD_UNITS.GRAM[0],
  MILLILITER: STANDARD_UNITS.MILLILITER[0],
  UNIT: STANDARD_UNITS.UNIT[0],
};

export const PRESENTATION_KEY = "presentacion";

export type Presentation = { name: string; size: number } | null;

/** Unidades disponibles para registrar movimientos de un insumo. */
export function inputUnitsFor(unit: Unit, presentation: Presentation = null): InputUnit[] {
  const units = [...STANDARD_UNITS[unit]];
  if (presentation && presentation.size > 0) {
    units.push({ key: PRESENTATION_KEY, label: presentation.name, factor: presentation.size });
  }
  return units;
}

/** Busca una unidad por su clave; null si no aplica a este insumo. */
export function findInputUnit(
  unit: Unit,
  key: string,
  presentation: Presentation = null,
): InputUnit | null {
  return inputUnitsFor(unit, presentation).find((u) => u.key === key) ?? null;
}

/** Las cantidades se guardan con 3 decimales (numeric(14,3)). */
export function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function toBase(amount: number, factor: number): number {
  return round3(amount * factor);
}

export function fromBase(amount: number, factor: number): number {
  return round3(amount / factor);
}

/** Convierte un costo por unidad de entrada (p. ej. $/kg) a costo por unidad base ($/g). */
export function costToBase(costPerInputUnit: number, factor: number): number {
  return costPerInputUnit / factor;
}

const number = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 3 });
const compact = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });

/**
 * Formatea una cantidad en unidad base. Desde 1.000 g o 1.000 ml se muestra
 * en kg o L para que sea fácil de leer (20.000 g → "20 kg").
 */
export function formatQuantity(value: number, unit: Unit): string {
  const main = MAIN_UNIT[unit];
  if (main.factor > 1 && Math.abs(value) >= main.factor) {
    return `${compact.format(value / main.factor)} ${main.label}`;
  }
  return `${number.format(value)} ${BASE_UNIT[unit].label}`;
}

/**
 * Interpreta números escritos como en Colombia: coma decimal y punto de miles
 * ("1,5" → 1.5; "1.500" → 1500; "2.500,75" → 2500.75). Sin coma, un punto
 * seguido de otra cosa que grupos de 3 dígitos se toma como decimal ("0.5").
 */
export function parseDecimal(raw: string): number {
  const s = raw.trim().replace(/\s/g, "");
  if (s === "") return Number.NaN;
  if (s.includes(",")) return Number(s.replace(/\./g, "").replace(",", "."));
  if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) return Number(s.replace(/\./g, ""));
  return Number(s);
}
