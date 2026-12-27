import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { canChangeTable, hasActiveOrders, summarizeSession } from "@/domain/tables";
import type { TableStatus } from "@/domain/types";
import type { TableInput } from "@/lib/validation";
import { DomainError } from "./errors";

const minutesSince = (date: Date | null, now: number) =>
  date ? Math.max(0, Math.floor((now - date.getTime()) / 60_000)) : null;

/** Mapa del salón: mesas activas con su estado y la cuenta abierta, si la hay. */
export async function getFloor() {
  // Ordenadas por número: las zonas aparecen en el orden de su primera mesa.
  const tables = await db.diningTable.findMany({
    where: { active: true },
    orderBy: { number: "asc" },
    include: {
      sessions: {
        where: { closedAt: null },
        include: { orders: { select: { status: true, total: true } } },
      },
    },
  });
  const now = Date.now();
  return tables.map(({ sessions, ...t }) => ({
    id: t.id,
    number: t.number,
    seats: t.seats,
    zone: t.zone,
    status: t.status,
    reservationNote: t.reservationNote,
    minutes: minutesSince(t.statusSince, now),
    summary: summarizeSession(sessions.flatMap((s) => s.orders)),
  }));
}

/** Detalle de una mesa con los pedidos de su cuenta abierta (la "cuenta" para cobrar). */
export async function getTableDetail(id: string) {
  const table = await db.diningTable.findUnique({
    where: { id },
    include: {
      sessions: {
        where: { closedAt: null },
        include: {
          orders: {
            orderBy: { createdAt: "asc" },
            include: { items: true },
          },
        },
      },
    },
  });
  if (!table) return null;
  const { sessions, ...t } = table;
  const orders = sessions.flatMap((s) => s.orders);
  return {
    ...t,
    minutes: minutesSince(t.statusSince, Date.now()),
    orders,
    summary: summarizeSession(orders),
  };
}

/** Mesas para elegir en caja, con su estado actual. */
export function listTablesForOrder() {
  return db.diningTable.findMany({
    where: { active: true },
    orderBy: { number: "asc" },
    select: { id: true, number: true, seats: true, zone: true, status: true },
  });
}

/** Todas las mesas, incluidas las desactivadas, para la configuración del salón. */
export function listTables() {
  return db.diningTable.findMany({ orderBy: [{ active: "desc" }, { number: "asc" }] });
}

export function createTable(data: Omit<TableInput, "zone"> & { zone?: string }) {
  return db.diningTable.create({ data: { ...data, zone: data.zone ?? null } });
}

export function updateTable(id: string, data: TableInput) {
  return db.diningTable.update({ where: { id }, data: { ...data, zone: data.zone ?? null } });
}

export async function setTableActive(id: string, active: boolean) {
  // Sólo se desactiva una mesa libre, para no perder una cuenta abierta.
  const updated = await db.diningTable.updateMany({
    where: active ? { id } : { id, status: "FREE" },
    data: { active },
  });
  if (updated.count === 0) {
    throw new DomainError("Sólo se puede desactivar una mesa libre (sin clientes ni reserva).");
  }
}

/**
 * Cambia el estado de una mesa. `from` es el estado que veía el usuario: si
 * otra persona la cambió entre tanto, la actualización no aplica.
 */
export async function changeTableStatus(input: {
  tableId: string;
  from: TableStatus;
  to: TableStatus;
  reservationNote?: string;
}) {
  const { tableId, from, to } = input;
  if (!canChangeTable(from, to)) throw new DomainError("Ese cambio no es válido para la mesa.");
  if (to === "RESERVED" && !input.reservationNote) {
    throw new DomainError("Indica a nombre de quién es la reserva.");
  }

  await db.$transaction(async (tx) => {
    const now = new Date();
    const updated = await tx.diningTable.updateMany({
      where: { id: tableId, status: from, active: true },
      data: {
        status: to,
        statusSince: to === "FREE" ? null : now,
        reservationNote: to === "RESERVED" ? input.reservationNote : null,
      },
    });
    if (updated.count === 0) {
      throw new DomainError("La mesa fue actualizada por otra persona. Recarga la página.");
    }

    if (from === "OCCUPIED") {
      // Liberar = cerrar la cuenta. No se permite con pedidos sin entregar.
      const open = await tx.tableSession.findMany({
        where: { tableId, closedAt: null },
        include: { orders: { select: { status: true } } },
      });
      if (hasActiveOrders(open.flatMap((s) => s.orders))) {
        throw new DomainError(
          "La mesa tiene pedidos sin entregar. Márcalos como entregados o cancélalos antes de liberarla.",
        );
      }
      await tx.tableSession.updateMany({ where: { tableId, closedAt: null }, data: { closedAt: now } });
    }

    if (to === "OCCUPIED") {
      await tx.tableSession.create({ data: { tableId, openedAt: now } });
    }
  });
}

/**
 * Asocia un pedido nuevo a la cuenta de la mesa, dentro de la transacción del
 * pedido. Si la mesa estaba libre o reservada, la ocupa y abre la cuenta.
 */
export async function attachOrderToTable(tx: Prisma.TransactionClient, tableId: string) {
  const table = await tx.diningTable.findUnique({ where: { id: tableId } });
  if (!table || !table.active) throw new DomainError("La mesa no existe o está desactivada.");

  const now = new Date();
  const opened = await tx.diningTable.updateMany({
    where: { id: tableId, status: { in: ["FREE", "RESERVED"] } },
    data: { status: "OCCUPIED", statusSince: now, reservationNote: null },
  });
  if (opened.count === 1) {
    const session = await tx.tableSession.create({ data: { tableId, openedAt: now } });
    return { sessionId: session.id, tableNumber: table.number };
  }

  // Ya estaba ocupada. Esta actualización bloquea la fila hasta el final de la
  // transacción, para que nadie libere la mesa mientras se agrega el pedido.
  const locked = await tx.diningTable.updateMany({
    where: { id: tableId, status: "OCCUPIED" },
    data: { status: "OCCUPIED" },
  });
  if (locked.count === 0) throw new DomainError("La mesa cambió de estado. Intenta de nuevo.");
  const session =
    (await tx.tableSession.findFirst({ where: { tableId, closedAt: null }, orderBy: { openedAt: "desc" } })) ??
    (await tx.tableSession.create({ data: { tableId, openedAt: now } }));
  return { sessionId: session.id, tableNumber: table.number };
}
