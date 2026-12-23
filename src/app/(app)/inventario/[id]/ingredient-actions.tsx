"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage, SubmitButton, TextField } from "@/components/ui/form";
import { useFormAction } from "@/components/ui/use-form-action";
import { MANUAL_MOVEMENT_TYPES, type ManualMovementType } from "@/domain/inventory";
import { MOVEMENT_LABEL } from "@/domain/labels";
import type { Unit } from "@/domain/types";
import { formatQuantity, inputUnitsFor, parseDecimal, toBase, type Presentation } from "@/domain/units";
import { cn } from "@/lib/cn";
import { registerMovementAction, setIngredientActiveAction } from "@/server/actions/inventory";

const QUANTITY_LABEL: Record<ManualMovementType, string> = {
  PURCHASE: "Cantidad comprada",
  WASTE: "Cantidad perdida",
  ADJUSTMENT: "Conteo físico (stock real)",
};

export function MovementForm({
  ingredientId,
  unit,
  presentation,
  canSetCost,
}: {
  ingredientId: string;
  unit: Unit;
  presentation: Presentation;
  canSetCost: boolean;
}) {
  const units = inputUnitsFor(unit, presentation);
  const [type, setType] = useState<ManualMovementType>("PURCHASE");
  // Por defecto se ofrece la presentación de compra, o kg/L si existen.
  const [unitKey, setUnitKey] = useState(units[units.length - 1].key === "presentacion" ? "presentacion" : units[Math.min(1, units.length - 1)].key);
  const [amount, setAmount] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const { state, pending, onSubmit } = useFormAction(async (prev, formData) => {
    const result = await registerMovementAction(ingredientId, prev, formData);
    if (result.ok) {
      formRef.current?.reset();
      setAmount("");
    }
    return result;
  });
  const errors = state.fieldErrors ?? {};
  const selected = units.find((u) => u.key === unitKey) ?? units[0];
  const parsed = parseDecimal(amount);
  const equivalent =
    Number.isFinite(parsed) && parsed > 0 && selected.factor !== 1
      ? `= ${formatQuantity(toBase(parsed, selected.factor), unit)}`
      : undefined;

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit} noValidate className="space-y-4">
      <fieldset>
        <legend className="sr-only">Tipo de movimiento</legend>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-ink-900/5 p-1">
          {MANUAL_MOVEMENT_TYPES.map((t) => (
            <label
              key={t}
              className={cn(
                "cursor-pointer rounded-md py-2 text-center text-xs font-medium has-focus-visible:outline-2 has-focus-visible:outline-brand-600 sm:text-sm",
                type === t ? "bg-white shadow-xs" : "text-ink-700",
              )}
            >
              <input
                type="radio"
                name="type"
                value={t}
                checked={type === t}
                onChange={() => setType(t)}
                className="sr-only"
              />
              {t === "ADJUSTMENT" ? "Ajuste" : MOVEMENT_LABEL[t]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-[1fr_auto] items-start gap-2">
        <TextField
          label={QUANTITY_LABEL[type]}
          name="quantity"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          hint={equivalent ?? "Usa coma para decimales: 1,5"}
          error={errors.quantity}
        />
        <label className="block space-y-1.5">
          <span className="block text-sm font-medium text-ink-800">Unidad</span>
          <select
            name="inputUnit"
            value={unitKey}
            onChange={(e) => setUnitKey(e.target.value)}
            className="block h-[46px] max-w-40 rounded-lg border border-ink-900/15 bg-white px-2"
          >
            {units.map((u) => (
              <option key={u.key} value={u.key}>
                {u.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {type === "PURCHASE" && canSetCost && (
        <TextField
          label={`Precio por ${selected.label} (opcional)`}
          name="unitCost"
          inputMode="decimal"
          error={errors.unitCost}
          hint="Actualiza el costo promedio ponderado."
        />
      )}
      <TextField label="Nota" name="note" placeholder="Proveedor, motivo…" error={errors.note} />
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="w-full">
        Registrar
      </SubmitButton>
    </form>
  );
}

export function ArchiveIngredientButton({ ingredientId, active }: { ingredientId: string; active: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="secondary"
      className={active ? "text-red-700" : undefined}
      disabled={pending}
      onClick={() => {
        if (active && !window.confirm("¿Archivar este insumo?")) return;
        startTransition(async () => {
          const result = await setIngredientActiveAction(ingredientId, !active);
          if (!result.ok && result.message) alert(result.message);
        });
      }}
    >
      {active ? "Archivar" : "Restaurar"}
    </Button>
  );
}
