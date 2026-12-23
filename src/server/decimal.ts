import "server-only";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Convierte un numeric de Postgres (Prisma.Decimal) en number. Las cantidades
 * tienen como máximo 3 decimales y 11 dígitos enteros, por lo que caben sin
 * pérdida en un number.
 */
export function toNumber(value: Prisma.Decimal | number): number {
  return typeof value === "number" ? value : value.toNumber();
}
