import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";
import { PlusIcon } from "@/components/icons";
import { OrderStatusBadge } from "@/components/status-badge";
import { LinkButton } from "@/components/ui/button";
import { Card, EmptyState, PageHeader, PageSkeleton } from "@/components/ui/primitives";
import { ORDER_STATUS_LABEL, ORDER_TYPE_LABEL } from "@/domain/labels";
import { can } from "@/domain/permissions";
import { OrderStatus } from "@/domain/types";
import { requirePermission } from "@/lib/auth/dal";
import { cn } from "@/lib/cn";
import { formatCOP, formatDateTime } from "@/lib/format";
import { listOrders } from "@/server/orders";

export const metadata: Metadata = { title: "Pedidos" };

const filtersSchema = z.object({
  estado: z.enum(OrderStatus).optional().catch(undefined),
  pagina: z.coerce.number().int().min(1).catch(1).default(1),
});

export default function OrdersPage({ searchParams }: PageProps<"/pedidos">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}

function orderLabel(o: { type: keyof typeof ORDER_TYPE_LABEL; tableNumber: string | null; customerName: string | null }) {
  if (o.type === "DINE_IN") return `Mesa ${o.tableNumber}`;
  return o.customerName ? `${ORDER_TYPE_LABEL[o.type]} · ${o.customerName}` : ORDER_TYPE_LABEL[o.type];
}

async function Orders({ searchParams }: Pick<PageProps<"/pedidos">, "searchParams">) {
  const user = await requirePermission("orders:view");
  const { estado, pagina } = filtersSchema.parse(await searchParams);
  const { orders, pageCount } = await listOrders({ status: estado, page: pagina });

  const href = (params: { estado?: string; pagina?: number }) => {
    const q = new URLSearchParams();
    if (params.estado) q.set("estado", params.estado);
    if (params.pagina && params.pagina > 1) q.set("pagina", String(params.pagina));
    const s = q.toString();
    return s ? `/pedidos?${s}` : "/pedidos";
  };

  return (
    <>
      <PageHeader
        title="Pedidos"
        description="Historial y estado de los pedidos."
        actions={
          can(user.role, "orders:create") && (
            <LinkButton href="/pedidos/nuevo">
              <PlusIcon /> Nuevo pedido
            </LinkButton>
          )
        }
      />

      <nav aria-label="Filtrar por estado" className="-mx-4 mb-4 overflow-x-auto px-4">
        <ul className="flex gap-2">
          {[undefined, ...Object.values(OrderStatus)].map((s) => (
            <li key={s ?? "all"}>
              <Link
                href={href({ estado: s })}
                aria-current={estado === s ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap",
                  estado === s
                    ? "border-ink-900 bg-ink-900 text-white"
                    : "border-ink-900/15 bg-white text-ink-800 hover:bg-ink-900/5",
                )}
              >
                {s ? ORDER_STATUS_LABEL[s] : "Todos"}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {orders.length === 0 ? (
        <EmptyState title="No hay pedidos" description="Los pedidos que se creen aparecerán aquí." />
      ) : (
        <Card className="overflow-hidden">
          {/* Tabla en escritorio */}
          <table className="hidden w-full text-sm md:table">
            <thead className="bg-ink-900/[0.03] text-left text-ink-700">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">#</th>
                <th scope="col" className="px-4 py-3 font-medium">Pedido</th>
                <th scope="col" className="px-4 py-3 font-medium">Fecha</th>
                <th scope="col" className="px-4 py-3 font-medium">Estado</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-900/10">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-ink-900/[0.02]">
                  <td className="px-4 py-3 font-semibold tabular-nums">
                    <Link href={`/pedidos/${o.id}`} className="hover:underline">
                      #{o.number}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    {orderLabel(o)}
                    <span className="block text-xs text-ink-700/70">
                      {o._count.items} {o._count.items === 1 ? "producto" : "productos"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-ink-700">{formatDateTime(o.createdAt)}</td>
                  <td className="px-4 py-3"><OrderStatusBadge status={o.status} /></td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">{formatCOP(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Lista en móvil */}
          <ul className="divide-y divide-ink-900/10 md:hidden">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/pedidos/${o.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-ink-900/5">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      #{o.number} <span className="font-normal text-ink-700">· {orderLabel(o)}</span>
                    </p>
                    <p className="text-xs text-ink-700/70">{formatDateTime(o.createdAt)}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="font-medium tabular-nums">{formatCOP(o.total)}</span>
                    <OrderStatusBadge status={o.status} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {pageCount > 1 && (
        <nav aria-label="Paginación" className="mt-4 flex items-center justify-between text-sm">
          {pagina > 1 ? (
            <Link href={href({ estado, pagina: pagina - 1 })} className="font-medium text-brand-700 hover:underline">
              ← Anterior
            </Link>
          ) : <span />}
          <span className="text-ink-700">Página {pagina} de {pageCount}</span>
          {pagina < pageCount ? (
            <Link href={href({ estado, pagina: pagina + 1 })} className="font-medium text-brand-700 hover:underline">
              Siguiente →
            </Link>
          ) : <span />}
        </nav>
      )}
    </>
  );
}
