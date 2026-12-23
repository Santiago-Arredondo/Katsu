"use client";

import { ORDER_STATUS_ACTION } from "@/domain/labels";
import type { OrderStatus } from "@/domain/types";
import { cn } from "@/lib/cn";
import { changeOrderStatusAction } from "@/server/actions/orders";
import { FormMessage, SubmitButton } from "./ui/form";
import { useFormAction } from "./ui/use-form-action";

/**
 * Botones para avanzar un pedido. El servidor decide qué estados se ofrecen
 * según el flujo y el rol; la acción vuelve a validarlo al ejecutarse.
 */
export function OrderStatusActions({
  orderId,
  statuses,
  compact,
}: {
  orderId: string;
  statuses: OrderStatus[];
  compact?: boolean;
}) {
  const { state, pending, onSubmit } = useFormAction(changeOrderStatusAction, {
    confirm: (submitter) =>
      (submitter as HTMLButtonElement | null)?.value !== "CANCELLED" ||
      window.confirm("¿Cancelar este pedido? Los insumos se devolverán al inventario."),
  });
  if (statuses.length === 0) return null;

  return (
    <div className="space-y-2">
      <form
        method="post" onSubmit={onSubmit}
        className={cn("flex gap-2", compact ? "flex-wrap" : "flex-col sm:flex-row md:flex-col")}
      >
        <input type="hidden" name="orderId" value={orderId} />
        {statuses.map((s) => (
          <SubmitButton
            key={s}
            name="status"
            value={s}
            pending={pending}
            variant={s === "CANCELLED" ? "secondary" : "primary"}
            size={compact ? "sm" : "md"}
            pendingText="Actualizando…"
            className={cn(s === "CANCELLED" && "text-red-700", !compact && "sm:flex-1")}
          >
            {ORDER_STATUS_ACTION[s]}
          </SubmitButton>
        ))}
      </form>
      {state.ok === false && <FormMessage state={state} />}
    </div>
  );
}
