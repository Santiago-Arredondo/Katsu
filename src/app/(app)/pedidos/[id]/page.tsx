import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderStatusActions } from "@/components/order-status-actions";
import { OrderStatusBadge } from "@/components/status-badge";
import { Card, PageSkeleton } from "@/components/ui/primitives";
import { ORDER_TYPE_LABEL, PAYMENT_LABEL } from "@/domain/labels";
import { nextStatuses } from "@/domain/orders";
import { canSetOrderStatus } from "@/domain/permissions";
import { requirePermission } from "@/lib/auth/dal";
import { formatCOP, formatDateTime } from "@/lib/format";
import { getOrder } from "@/server/orders";

export const metadata: Metadata = { title: "Detalle del pedido" };

export default function OrderPage(props: PageProps<"/pedidos/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <OrderDetail {...props} />
    </Suspense>
  );
}

async function OrderDetail({ params, searchParams }: PageProps<"/pedidos/[id]">) {
  const user = await requirePermission("orders:view");
  const [{ id }, { creado }] = await Promise.all([params, searchParams]);
  const order = await getOrder(id);
  if (!order) notFound();

  const actions = nextStatuses(order.status).filter((s) => canSetOrderStatus(user.role, s));

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/pedidos" className="text-sm font-medium text-brand-700 hover:underline">
        ← Pedidos
      </Link>

      {creado && (
        <p role="status" className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Pedido #{order.number} creado y enviado a cocina.
        </p>
      )}

      <div className="mt-4 mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold text-ink-950 sm:text-3xl">Pedido #{order.number}</h1>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_16rem]">
        <Card className="p-5">
          <h2 className="mb-3 font-semibold">Productos</h2>
          <ul className="divide-y divide-ink-900/10">
            {order.items.map((item) => (
              <li key={item.id} className="flex gap-3 py-3">
                <span className="font-semibold tabular-nums">{item.quantity}×</span>
                <div className="flex-1">
                  <p>{item.productName}</p>
                  {item.notes && <p className="text-sm text-ink-700/80">Nota: {item.notes}</p>}
                </div>
                <span className="tabular-nums">{formatCOP(item.unitPrice * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-ink-900/10 pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-700">Subtotal</dt>
              <dd className="tabular-nums">{formatCOP(order.subtotal)}</dd>
            </div>
            {order.deliveryFee > 0 && (
              <div className="flex justify-between">
                <dt className="text-ink-700">Domicilio</dt>
                <dd className="tabular-nums">{formatCOP(order.deliveryFee)}</dd>
              </div>
            )}
            <div className="flex justify-between text-base font-semibold">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatCOP(order.total)}</dd>
            </div>
          </dl>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <dl className="space-y-3 text-sm">
              <Info label="Tipo" value={ORDER_TYPE_LABEL[order.type]} />
              {order.tableNumber && (
                <Info
                  label="Mesa"
                  value={
                    order.tableSession ? (
                      <Link href={`/mesas/${order.tableSession.tableId}`} className="text-brand-700 underline">
                        Mesa {order.tableNumber} · ver cuenta
                      </Link>
                    ) : (
                      order.tableNumber
                    )
                  }
                />
              )}
              {order.customerName && <Info label="Cliente" value={order.customerName} />}
              {order.customerPhone && (
                <Info
                  label="Teléfono"
                  value={<a href={`tel:${order.customerPhone}`} className="text-brand-700 underline">{order.customerPhone}</a>}
                />
              )}
              {order.address && <Info label="Dirección" value={order.address} />}
              <Info label="Pago" value={PAYMENT_LABEL[order.paymentMethod]} />
              <Info label="Creado" value={formatDateTime(order.createdAt)} />
              <Info label="Atendió" value={order.createdBy.name} />
              {order.notes && <Info label="Notas" value={order.notes} />}
            </dl>
          </Card>
          <OrderStatusActions orderId={order.id} statuses={actions} />
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-ink-700/70">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
