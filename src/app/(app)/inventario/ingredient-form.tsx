"use client";

import { useState } from "react";
import { LinkButton } from "@/components/ui/button";
import { FormMessage, SelectField, SubmitButton, TextField } from "@/components/ui/form";
import { Card } from "@/components/ui/primitives";
import { useFormAction } from "@/components/ui/use-form-action";
import { UNIT_NAME } from "@/domain/labels";
import { Unit } from "@/domain/types";
import { BASE_UNIT, MAIN_UNIT } from "@/domain/units";
import type { ActionState } from "@/lib/action-state";

/** Valores ya expresados en la unidad principal (kg, L o und), como se escriben. */
export type IngredientFormValues = {
  name: string;
  unit: Unit;
  minStock: string;
  unitCost: string;
  presentationName: string;
  presentationSize: string;
};

const UNIT_HELP: Record<Unit, string> = {
  GRAM: "Arroz, pescados, verduras, salsas espesas… Las recetas se escriben en gramos.",
  MILLILITER: "Salsas líquidas, aceites, vinagre… Las recetas se escriben en mililitros.",
  UNIT: "Láminas de nori, gyozas, bebidas… Admite fracciones (½ lámina = 0,5).",
};

const PRESENTATION_EXAMPLE: Record<Unit, string> = {
  GRAM: "Ej.: Bulto 25 kg → 25000",
  MILLILITER: "Ej.: Garrafa 5 L → 5000",
  UNIT: "Ej.: Paquete x 50 → 50",
};

export function IngredientForm({
  action,
  ingredient,
  cancelHref,
  unitLocked,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  ingredient?: IngredientFormValues;
  cancelHref: string;
  /** La unidad no puede cambiar cuando ya hay movimientos registrados. */
  unitLocked?: boolean;
}) {
  const { state, pending, onSubmit } = useFormAction(action);
  const errors = state.fieldErrors ?? {};
  const [unit, setUnit] = useState<Unit>(ingredient?.unit ?? "GRAM");
  const main = MAIN_UNIT[unit].label;
  const base = BASE_UNIT[unit].label;

  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <Card className="space-y-4 p-5">
        <TextField label="Nombre" name="name" defaultValue={ingredient?.name} error={errors.name} />
        <SelectField
          label="Se mide en"
          name="unit"
          value={unit}
          onChange={(e) => setUnit(e.target.value as Unit)}
          disabled={unitLocked}
          options={Object.values(Unit).map((u) => ({ value: u, label: UNIT_NAME[u] }))}
          error={errors.unit}
          hint={unitLocked ? "No se puede cambiar: el insumo ya tiene movimientos." : UNIT_HELP[unit]}
        />
        {unitLocked && <input type="hidden" name="unit" value={unit} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label={`Stock mínimo (${main})`}
            name="minStock"
            inputMode="decimal"
            defaultValue={ingredient?.minStock ?? "0"}
            error={errors.minStock}
            hint="Por debajo de este valor se genera una alerta."
          />
          <TextField
            label={`Costo por ${main} (COP)`}
            name="unitCost"
            inputMode="decimal"
            defaultValue={ingredient?.unitCost ?? "0"}
            error={errors.unitCost}
            hint={unit === "GRAM" ? "Ej.: salmón a $60.000 el kilo → 60000" : undefined}
          />
        </div>

        <fieldset className="space-y-3 rounded-lg border border-ink-900/10 p-4">
          <legend className="px-1 text-sm font-medium text-ink-800">Presentación de compra (opcional)</legend>
          <p className="text-sm text-ink-700/80">
            Cómo lo vende tu proveedor. Luego podrás registrar compras como &quot;3 bultos&quot; o &quot;2 paquetes&quot;.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Nombre"
              name="presentationName"
              placeholder={unit === "UNIT" ? "Paquete x 50" : unit === "GRAM" ? "Bulto 25 kg" : "Garrafa 5 L"}
              defaultValue={ingredient?.presentationName}
              error={errors.presentationName}
            />
            <TextField
              label={`Contenido (${base})`}
              name="presentationSize"
              inputMode="decimal"
              defaultValue={ingredient?.presentationSize}
              error={errors.presentationSize}
              hint={PRESENTATION_EXAMPLE[unit]}
            />
          </div>
        </fieldset>

        {!ingredient && (
          <p className="text-sm text-ink-700/80">
            El stock inicial se carga después, registrando una compra o un ajuste de conteo.
          </p>
        )}
        {state.ok === false && <FormMessage state={state} />}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <LinkButton href={cancelHref} variant="secondary">
            Cancelar
          </LinkButton>
          <SubmitButton pending={pending}>{ingredient ? "Guardar cambios" : "Crear insumo"}</SubmitButton>
        </div>
      </Card>
    </form>
  );
}
