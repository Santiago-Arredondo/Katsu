"use client";

import { useRef, useState, useTransition } from "react";
import { TableStatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { FormMessage, SubmitButton, TextField } from "@/components/ui/form";
import { Badge } from "@/components/ui/primitives";
import { useFormAction } from "@/components/ui/use-form-action";
import type { ActionState } from "@/lib/action-state";
import type { TableStatus } from "@/domain/types";
import { saveTableAction, setTableActiveAction } from "@/server/actions/tables";

type TableValues = { number?: number; seats?: number; zone?: string | null };

function TableFields({ values, state }: { values: TableValues; state: ActionState }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-[6rem_6rem_1fr]">
      <TextField
        label="Número"
        name="number"
        inputMode="numeric"
        defaultValue={values.number?.toString()}
        error={state.fieldErrors?.number}
      />
      <TextField
        label="Puestos"
        name="seats"
        inputMode="numeric"
        defaultValue={values.seats?.toString() ?? "4"}
        error={state.fieldErrors?.seats}
      />
      <TextField
        label="Zona (opcional)"
        name="zone"
        placeholder="Salón, Terraza, Barra…"
        defaultValue={values.zone ?? ""}
        maxLength={40}
        error={state.fieldErrors?.zone}
        className="col-span-2 sm:col-span-1"
      />
    </div>
  );
}

export function NewTableForm({ nextNumber }: { nextNumber: number }) {
  const formRef = useRef<HTMLFormElement>(null);
  // Tras crear una mesa se propone el siguiente número.
  const [suggested, setSuggested] = useState(nextNumber);
  const { state, pending, onSubmit } = useFormAction(async (prev, formData) => {
    const result = await saveTableAction(null, prev, formData);
    if (result.ok) {
      setSuggested(Number(formData.get("number")) + 1);
      formRef.current?.reset();
    }
    return result;
  });
  return (
    <form ref={formRef} method="post" onSubmit={onSubmit} noValidate className="space-y-3">
      <TableFields key={suggested} values={{ number: suggested }} state={state} />
      <div className="flex flex-wrap items-center justify-end gap-3">
        <FormMessage state={state} />
        <SubmitButton pending={pending}>Agregar mesa</SubmitButton>
      </div>
    </form>
  );
}

export function TableRow({
  table,
}: {
  table: { id: string; number: number; seats: number; zone: string | null; active: boolean; status: TableStatus };
}) {
  const [editing, setEditing] = useState(false);
  const [toggling, startToggle] = useTransition();
  const [error, setError] = useState<string>();
  const { state, pending, onSubmit } = useFormAction(async (prev, formData) => {
    const result = await saveTableAction(table.id, prev, formData);
    if (result.ok) setEditing(false);
    return result;
  });

  if (editing) {
    return (
      <li className="p-4">
        <form method="post" onSubmit={onSubmit} noValidate className="space-y-3">
          <TableFields values={table} state={state} />
          {state.ok === false && <FormMessage state={state} />}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setEditing(false)}>
              Cancelar
            </Button>
            <SubmitButton pending={pending} size="sm">
              Guardar
            </SubmitButton>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="w-16 font-semibold">Mesa {table.number}</span>
        <span className="flex-1 text-sm text-ink-700">
          {table.seats} {table.seats === 1 ? "puesto" : "puestos"}
          {table.zone && ` · ${table.zone}`}
        </span>
        {table.active ? <TableStatusBadge status={table.status} /> : <Badge>Desactivada</Badge>}
        <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
          Editar
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={toggling}
          onClick={() =>
            startToggle(async () => {
              const result = await setTableActiveAction(table.id, !table.active);
              setError(result.ok ? undefined : result.message);
            })
          }
        >
          {table.active ? "Desactivar" : "Activar"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </li>
  );
}
