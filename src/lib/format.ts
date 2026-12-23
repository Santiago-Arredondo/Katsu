export { formatQuantity } from "@/domain/units";

const TIME_ZONE = "America/Bogota";

const cop = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

export function formatCOP(value: number): string {
  return cop.format(value);
}

export function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: TIME_ZONE,
  }).format(date);
}

export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat("es-CO", {
    timeStyle: "short",
    timeZone: TIME_ZONE,
  }).format(date);
}

/** Inicio del día actual en Bogotá (UTC-5, sin horario de verano). */
export function startOfTodayBogota(now: Date = new Date()): Date {
  const offsetMs = 5 * 60 * 60 * 1000;
  const local = new Date(now.getTime() - offsetMs);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() + offsetMs);
}
