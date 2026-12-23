import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { OrderStatusActions } from "@/components/order-status-actions";
import { Card, PageHeader, PageSkeleton } from "@/components/ui/primitives";
import { ORDER_STATUS_LABEL, ORDER_TYPE_LABEL } from "@/domain/labels";
import { nextStatuses } from "@/domain/orders";
import { canSetOrderStatus } from "@/domain/permissions";
import type { OrderStatus } from "@/domain/types";
import { requirePermission } from "@/lib/auth/dal";
import { cn } from "@/lib/cn";
import { formatTime } from "@/lib/format";
import { listKitchenOrders } from "@/server/orders";

export const metadata: Metadata = { title: "Cocina" };

const COLUMNS: { status: OrderStatus; accent: string }[] = [
  { status: "PENDING", accent: "border-t-amber-500" },
  { status: "PREPARING", accent: "border-t-sky-500" },
  { status: "READY", accent: "border-t-emerald-500" },
];

export default function KitchenPage() {
  return (
    <>
      <PageHeader
        title="Cocina"
        description="Pedidos en curso, del más antiguo al más reciente. Se actualiza solo cada 15 segundos."
      />
      <Suspense fallback={<PageSkeleton />}>
        <KitchenBoard />
      </Suspense>
      <AutoRefresh seconds={15} />
    </>
  );
}

async function KitchenBoard() {
  const user = await requirePermission("kitchen:view");
  const orders = await listKitchenOrders();

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {COLUMNS.map(({ status, accent }) => {
        const column = orders.filter((o) => o.status === status);
        return (
          <section key={status} aria-labelledby={`col-${status}`} className="min-w-0">
            <h2 id={`col-${status}`} className="mb-3 flex items-center justify-between font-semibold">
              {ORDER_STATUS_LABEL[status]}
              <span className="rounded-full bg-ink-900/5 px-2.5 py-0.5 text-sm tabular-nums">{column.length}</span>
            </h2>
            <ul className="space-y-3">
              {column.length === 0 && (
                <li className="rounded-xl border border-dashed border-ink-900/15 py-8 text-center text-sm text-ink-700/70">
                  Sin pedidos
                </li>
              )}
              {column.map((o) => {
                const minutes = o.elapsedMinutes;
                const actions = nextStatuses(o.status).filter(
                  (s) => s !== "CANCELLED" && canSetOrderStatus(user.role, s),
                );
                return (
                  <li key={o.id}>
                    <Card className={cn("border-t-4 p-4", accent)}>
                      <div className="mb-2 flex items-baseline justify-between gap-2">
                        <Link href={`/pedidos/${o.id}`} className="text-lg font-bold hover:underline">
                          #{o.number}
                        </Link>
                        <span
                          className={cn(
                            "text-sm tabular-nums",
                            minutes >= 20 && status !== "READY" ? "font-semibold text-red-700" : "text-ink-700",
                          )}
                        >
                          {formatTime(o.createdAt)} · {minutes} min
                        </span>
                      </div>
                      <p className="mb-3 text-sm font-medium text-ink-700">
                        {o.type === "DINE_IN" ? `Mesa ${o.tableNumber}` : ORDER_TYPE_LABEL[o.type]}
                        {o.customerName && ` · ${o.customerName}`}
                      </p>
                      <ul className="mb-3 space-y-1.5">
                        {o.items.map((item) => (
                          <li key={item.id}>
                            <span className="font-semibold tabular-nums">{item.quantity}×</span>{" "}
                            {item.productName}
                            {item.notes && (
                              <span className="block pl-6 text-sm text-brand-700">↳ {item.notes}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                      {o.notes && (
                        <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{o.notes}</p>
                      )}
                      <OrderStatusActions orderId={o.id} statuses={actions} compact />
                    </Card>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
