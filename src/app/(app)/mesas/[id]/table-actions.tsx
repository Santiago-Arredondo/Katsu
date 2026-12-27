"use client";

import { LinkButton } from "@/components/ui/button";
import { FormMessage, SubmitButton, TextField } from "@/components/ui/form";
import { Card } from "@/components/ui/primitives";
import { useFormAction } from "@/components/ui/use-form-action";
import type { TableStatus } from "@/domain/types";
import { changeTableStatusAction } from "@/server/actions/tables";

type Props = {
  table: { id: string; number: number; status: TableStatus };
  /** Pedidos de la cuenta que aún no se han entregado. */
  activeOrders: number;
  canOrder: boolean;
};

/** Acciones sobre la mesa según su estado. El servidor vuelve a validar cada cambio. */
export function TableActions({ table, activeOrders, canOrder }: Props) {
  const { state, pending, onSubmit } = useFormAction(changeTableStatusAction, {
    confirm: (submitter) =>
      (submitter as HTMLButtonElement | null)?.value !== "FREE" ||
      table.status !== "OCCUPIED" ||
      window.confirm(`¿Cerrar la cuenta y liberar la mesa ${table.number}?`),
  });
  const hidden = (
    <>
      <input type="hidden" name="tableId" value={table.id} />
      <input type="hidden" name="from" value={table.status} />
    </>
  );

  return (
    <Card className="space-y-3 p-4">
      {table.status === "FREE" && (
        <>
          <form method="post" onSubmit={onSubmit}>
            {hidden}
            <SubmitButton name="to" value="OCCUPIED" pending={pending} variant="secondary" className="w-full" pendingText="Actualizando…">
              Ocupar sin pedido
            </SubmitButton>
          </form>
          <form method="post" onSubmit={onSubmit} noValidate className="space-y-2 border-t border-ink-900/10 pt-3">
            {hidden}
            <TextField
              label="Reservar a nombre de"
              name="reservationNote"
              placeholder="Ej. Laura · 8:00 p. m."
              maxLength={80}
              error={state.fieldErrors?.reservationNote}
            />
            <SubmitButton name="to" value="RESERVED" pending={pending} variant="secondary" className="w-full" pendingText="Actualizando…">
              Reservar mesa
            </SubmitButton>
          </form>
        </>
      )}

      {table.status === "RESERVED" && (
        <form method="post" onSubmit={onSubmit} className="flex flex-col gap-2">
          {hidden}
          <SubmitButton name="to" value="OCCUPIED" pending={pending} className="w-full" pendingText="Actualizando…">
            Llegaron · ocupar mesa
          </SubmitButton>
          {canOrder && (
            <LinkButton href={`/pedidos/nuevo?mesa=${table.id}`} variant="secondary" className="w-full">
              Llegaron · tomar pedido
            </LinkButton>
          )}
          <SubmitButton name="to" value="FREE" pending={pending} variant="ghost" className="w-full text-red-700" pendingText="Actualizando…">
            Cancelar reserva
          </SubmitButton>
        </form>
      )}

      {table.status === "OCCUPIED" && (
        <form method="post" onSubmit={onSubmit} className="space-y-2">
          {hidden}
          {activeOrders > 0 && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
              {activeOrders === 1 ? "Hay 1 pedido sin entregar." : `Hay ${activeOrders} pedidos sin entregar.`}{" "}
              Entrégalo o cancélalo antes de liberar la mesa.
            </p>
          )}
          <SubmitButton
            name="to"
            value="FREE"
            pending={pending}
            variant="secondary"
            className="w-full"
            disabled={pending || activeOrders > 0}
            pendingText="Liberando…"
          >
            Cerrar cuenta y liberar
          </SubmitButton>
        </form>
      )}

      {state.ok === false && !state.fieldErrors && <FormMessage state={state} />}
    </Card>
  );
}
