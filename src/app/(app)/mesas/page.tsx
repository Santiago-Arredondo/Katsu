import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { PlusIcon } from "@/components/icons";
import { TableStatusBadge } from "@/components/status-badge";
import { LinkButton } from "@/components/ui/button";
import { EmptyState, PageHeader, PageSkeleton } from "@/components/ui/primitives";
import { TABLE_STATUS_LABEL } from "@/domain/labels";
import { can } from "@/domain/permissions";
import type { TableStatus } from "@/domain/types";
import { requirePermission } from "@/lib/auth/dal";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/format";
import { getFloor } from "@/server/tables";

export const metadata: Metadata = { title: "Mesas" };

export default function TablesPage() {
  return (
    <>
      <Suspense fallback={<PageSkeleton />}>
        <Floor />
      </Suspense>
      <AutoRefresh seconds={20} />
    </>
  );
}

const CARD_STYLE: Record<TableStatus, string> = {
  FREE: "border-emerald-500/40 bg-emerald-50/60",
  OCCUPIED: "border-brand-600/50 bg-brand-50/70",
  RESERVED: "border-amber-500/50 bg-amber-50/70",
};

const DOT: Record<TableStatus, string> = {
  FREE: "bg-emerald-500",
  OCCUPIED: "bg-brand-600",
  RESERVED: "bg-amber-500",
};

type FloorTable = Awaited<ReturnType<typeof getFloor>>[number];

async function Floor() {
  const user = await requirePermission("tables:view");
  const tables = await getFloor();
  const canOrder = can(user.role, "orders:create");

  const count = (s: TableStatus) => tables.filter((t) => t.status === s).length;
  const zones = new Map<string, FloorTable[]>();
  for (const t of tables) {
    const zone = t.zone ?? "Salón";
    zones.set(zone, [...(zones.get(zone) ?? []), t]);
  }

  return (
    <>
      <PageHeader
        title="Mesas"
        description="Estado del salón en tiempo real. Se actualiza solo cada 20 segundos."
        actions={
          can(user.role, "tables:manage") && (
            <LinkButton href="/mesas/configurar" variant="secondary">
              Configurar mesas
            </LinkButton>
          )
        }
      />

      {tables.length === 0 ? (
        <EmptyState
          title="Aún no hay mesas"
          description="Crea las mesas del salón para ver su disponibilidad y tomar pedidos por mesa."
          action={
            can(user.role, "tables:manage") && <LinkButton href="/mesas/configurar">Crear mesas</LinkButton>
          }
        />
      ) : (
        <>
          <ul aria-label="Resumen" className="mb-6 flex flex-wrap gap-2">
            {(["FREE", "OCCUPIED", "RESERVED"] as const).map((s) => (
              <li
                key={s}
                className="flex items-center gap-2 rounded-full border border-ink-900/10 bg-white px-3 py-1.5 text-sm"
              >
                <span className={cn("size-2.5 rounded-full", DOT[s])} aria-hidden="true" />
                {s === "FREE" ? "Libres" : s === "OCCUPIED" ? "Ocupadas" : "Reservadas"}
                <span className="font-semibold tabular-nums">{count(s)}</span>
              </li>
            ))}
          </ul>

          <div className="space-y-8">
            {[...zones].map(([zone, list]) => (
              <section key={zone} aria-label={zone}>
                {zones.size > 1 && (
                  <h2 className="mb-3 font-semibold text-ink-950">
                    {zone}
                  </h2>
                )}
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {list.map((t) => (
                    <li key={t.id}>
                      <TableCard table={t} canOrder={canOrder} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function TableCard({ table: t, canOrder }: { table: FloorTable; canOrder: boolean }) {
  const { summary } = t;
  const inKitchen = summary.pending + summary.preparing;
  return (
    <div
      className={cn(
        "relative flex h-full min-h-36 flex-col rounded-xl border-2 p-3 shadow-xs transition hover:shadow-md",
        CARD_STYLE[t.status],
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <Link
          href={`/mesas/${t.id}`}
          aria-label={`Mesa ${t.number}, ${TABLE_STATUS_LABEL[t.status]}`}
          className="text-2xl font-bold text-ink-950 after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-brand-600"
        >
          {t.number}
        </Link>
        <TableStatusBadge status={t.status} />
      </div>
      <p className="text-xs text-ink-700/80">
        {t.seats} {t.seats === 1 ? "puesto" : "puestos"}
      </p>

      <div className="mt-2 flex-1 space-y-0.5 text-sm">
        {t.status === "OCCUPIED" && (
          <>
            {summary.orderCount > 0 && <p className="font-semibold tabular-nums">{formatCOP(summary.total)}</p>}
            <p className="text-ink-700">
              {t.minutes} min ·{" "}
              {summary.orderCount === 0
                ? "sin pedidos aún"
                : `${summary.orderCount} ${summary.orderCount === 1 ? "pedido" : "pedidos"}`}
            </p>
            {inKitchen > 0 && <p className="text-sky-800">{inKitchen} en cocina</p>}
            {summary.ready > 0 && (
              <p className="font-semibold text-emerald-800">
                {summary.ready} {summary.ready === 1 ? "listo" : "listos"} para llevar
              </p>
            )}
          </>
        )}
        {t.status === "RESERVED" && (
          <p className="line-clamp-2 text-amber-900">{t.reservationNote}</p>
        )}
        {t.status === "FREE" && <p className="text-emerald-800">Disponible</p>}
      </div>

      {canOrder && (
        <Link
          href={`/pedidos/nuevo?mesa=${t.id}`}
          aria-label={`${t.status === "OCCUPIED" ? "Agregar pedido" : "Nuevo pedido"} en la mesa ${t.number}`}
          className="relative z-10 mt-3 inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-ink-900/15 bg-white text-sm font-medium hover:bg-ink-900/5"
        >
          <PlusIcon className="size-4" />
          {t.status === "OCCUPIED" ? "Agregar pedido" : "Nuevo pedido"}
        </Link>
      )}
    </div>
  );
}
