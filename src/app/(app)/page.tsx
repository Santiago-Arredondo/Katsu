import Link from "next/link";
import { Suspense } from "react";
import { AlertIcon, PlusIcon } from "@/components/icons";
import { LinkButton } from "@/components/ui/button";
import { Card, EmptyState, PageSkeleton } from "@/components/ui/primitives";
import { can } from "@/domain/permissions";
import { requirePermission } from "@/lib/auth/dal";
import { formatCOP, formatQuantity } from "@/lib/format";
import { getDashboardStats } from "@/server/orders";

export default function DashboardPage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}

async function Dashboard({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const user = await requirePermission("dashboard:view");
  const [{ denied }, stats] = await Promise.all([searchParams, getDashboardStats()]);
  const firstName = user.name.split(" ")[0];

  return (
    <>
      {denied && (
        <p role="alert" className="mb-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          No tienes permiso para ver esa sección.
        </p>
      )}

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-ink-700/80">Hola, {firstName} 👋</p>
          <h1 className="text-2xl font-semibold tracking-tight text-ink-950 sm:text-3xl">
            Resumen de hoy
          </h1>
        </div>
        {can(user.role, "orders:create") && (
          <LinkButton href="/pedidos/nuevo" size="lg">
            <PlusIcon /> Nuevo pedido
          </LinkButton>
        )}
      </div>

      <section aria-label="Indicadores" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Ventas de hoy" value={formatCOP(stats.revenueToday)} highlight />
        <Stat label="Pedidos de hoy" value={String(stats.ordersToday)} />
        <Stat label="Ticket promedio" value={formatCOP(stats.averageTicket)} />
        <Stat
          label="En curso"
          value={String(stats.pending + stats.preparing + stats.ready)}
          detail={`${stats.pending} pend. · ${stats.preparing} prep. · ${stats.ready} listos`}
        />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 font-semibold text-ink-950">Más vendidos hoy</h2>
          {stats.topItems.length === 0 ? (
            <EmptyState title="Aún no hay ventas hoy" />
          ) : (
            <ol className="space-y-3">
              {stats.topItems.map((item, i) => (
                <li key={item.name} className="flex items-center gap-3">
                  <span className="grid size-7 place-items-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
                    {i + 1}
                  </span>
                  <span className="flex-1 truncate">{item.name}</span>
                  <span className="text-sm font-medium tabular-nums">{item.quantity} und</span>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-ink-950">Insumos por reabastecer</h2>
            {can(user.role, "inventory:view") && (
              <Link href="/inventario?filtro=bajo" className="text-sm font-medium text-brand-700 hover:underline">
                Ver inventario
              </Link>
            )}
          </div>
          {stats.lowStock.length === 0 ? (
            <EmptyState title="Todo el inventario está sobre el mínimo" />
          ) : (
            <ul className="divide-y divide-ink-900/10">
              {stats.lowStock.slice(0, 8).map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-2.5">
                  <AlertIcon className="size-4 text-amber-600" />
                  <span className="flex-1 truncate">{i.name}</span>
                  <span className="text-sm tabular-nums text-ink-700">
                    {formatQuantity(i.stock, i.unit)}
                    <span className="text-ink-700/60"> / mín. {formatQuantity(i.minStock, i.unit)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

function Stat({
  label,
  value,
  detail,
  highlight,
}: {
  label: string;
  value: string;
  detail?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={
        highlight
          ? "rounded-xl bg-ink-900 p-4 text-white shadow-xs sm:p-5"
          : "rounded-xl border border-ink-900/10 bg-white p-4 shadow-xs sm:p-5"
      }
    >
      <p className={highlight ? "text-sm text-white/70" : "text-sm text-ink-700/80"}>{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{value}</p>
      {detail && <p className="mt-1 text-xs text-ink-700/70">{detail}</p>}
    </div>
  );
}
