import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { PlusIcon } from "@/components/icons";
import { OrderStatusBadge, TableStatusBadge } from "@/components/status-badge";
import { LinkButton } from "@/components/ui/button";
import { Card, EmptyState, PageSkeleton } from "@/components/ui/primitives";
import { can } from "@/domain/permissions";
import { requirePermission } from "@/lib/auth/dal";
import { formatCOP, formatTime } from "@/lib/format";
import { getTableDetail } from "@/server/tables";
import { TableActions } from "./table-actions";

export const metadata: Metadata = { title: "Mesa" };

export default function TablePage(props: PageProps<"/mesas/[id]">) {
  return (
    <>
      <Suspense fallback={<PageSkeleton />}>
        <TableDetail {...props} />
      </Suspense>
      <AutoRefresh seconds={20} />
    </>
  );
}

async function TableDetail({ params }: Pick<PageProps<"/mesas/[id]">, "params">) {
  const user = await requirePermission("tables:view");
  const { id } = await params;
  const table = await getTableDetail(id);
  if (!table) notFound();

  const { summary } = table;
  const canOrder = can(user.role, "orders:create") && table.active;
  const activeOrders = summary.pending + summary.preparing + summary.ready;

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/mesas" className="text-sm font-medium text-brand-700 hover:underline">
        ← Mesas
      </Link>

      <div className="mt-4 mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold text-ink-950 sm:text-3xl">Mesa {table.number}</h1>
        <TableStatusBadge status={table.status} />
        <span className="text-sm text-ink-700/80">
          {table.seats} {table.seats === 1 ? "puesto" : "puestos"}
          {table.zone && ` · ${table.zone}`}
          {!table.active && " · Desactivada"}
        </span>
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_17rem] md:items-start">
        <Card className="p-5">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-semibold">Cuenta de la mesa</h2>
            {table.status === "OCCUPIED" && table.statusSince && (
              <span className="text-sm text-ink-700">
                Desde las {formatTime(table.statusSince)} · {table.minutes} min
              </span>
            )}
          </div>

          {table.status !== "OCCUPIED" ? (
            <EmptyState
              title={table.status === "RESERVED" ? "Mesa reservada" : "Mesa libre"}
              description={
                table.status === "RESERVED"
                  ? (table.reservationNote ?? undefined)
                  : "La cuenta se abre al ocupar la mesa o al crear el primer pedido."
              }
            />
          ) : table.orders.length === 0 ? (
            <EmptyState title="Sin pedidos todavía" description="Los clientes ya están sentados." />
          ) : (
            <>
              <ul className="divide-y divide-ink-900/10">
                {table.orders.map((o) => (
                  <li key={o.id} className="py-3">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <Link href={`/pedidos/${o.id}`} className="font-semibold hover:underline">
                        Pedido #{o.number}
                      </Link>
                      <OrderStatusBadge status={o.status} />
                      <span className="ml-auto text-sm text-ink-700 tabular-nums">{formatTime(o.createdAt)}</span>
                    </div>
                    <ul className="space-y-0.5 text-sm">
                      {o.items.map((item) => (
                        <li
                          key={item.id}
                          className={o.status === "CANCELLED" ? "flex gap-2 text-ink-700/60 line-through" : "flex gap-2"}
                        >
                          <span className="tabular-nums">{item.quantity}×</span>
                          <span className="flex-1">{item.productName}</span>
                          <span className="tabular-nums">{formatCOP(item.unitPrice * item.quantity)}</span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex justify-between border-t border-ink-900/10 pt-3 text-lg font-semibold">
                <span>Total cuenta</span>
                <span className="tabular-nums">{formatCOP(summary.total)}</span>
              </div>
            </>
          )}
        </Card>

        <div className="space-y-4">
          {canOrder && table.status !== "RESERVED" && (
            <LinkButton href={`/pedidos/nuevo?mesa=${table.id}`} size="lg" className="w-full">
              <PlusIcon /> {table.status === "OCCUPIED" ? "Agregar pedido" : "Nuevo pedido"}
            </LinkButton>
          )}
          {can(user.role, "tables:operate") && table.active && (
            <TableActions
              table={{ id: table.id, number: table.number, status: table.status }}
              activeOrders={activeOrders}
              canOrder={canOrder}
            />
          )}
        </div>
      </div>
    </div>
  );
}
