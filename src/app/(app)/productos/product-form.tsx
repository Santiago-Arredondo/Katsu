"use client";

import { useState } from "react";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { Button, LinkButton } from "@/components/ui/button";
import {
  CheckboxField,
  FormMessage,
  SelectField,
  SubmitButton,
  TextAreaField,
  TextField,
} from "@/components/ui/form";
import { Card } from "@/components/ui/primitives";
import { useFormAction } from "@/components/ui/use-form-action";
import { UNIT_LABEL } from "@/domain/labels";
import type { Unit } from "@/domain/types";
import { parseDecimal, round3 } from "@/domain/units";
import type { ActionState } from "@/lib/action-state";
import { formatCOP } from "@/lib/format";

type IngredientOption = { id: string; name: string; unit: Unit; unitCost: number };

export type ProductFormValues = {
  name: string;
  description: string | null;
  price: number;
  categoryId: string;
  available: boolean;
  recipe: { ingredientId: string; quantity: number }[];
};

export function ProductForm({
  action,
  categories,
  ingredients,
  product,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  categories: { id: string; name: string }[];
  ingredients: IngredientOption[];
  product?: ProductFormValues;
}) {
  const { state, pending, onSubmit } = useFormAction(action);
  const errors = state.fieldErrors ?? {};
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [recipe, setRecipe] = useState<{ ingredientId: string; quantity: string }[]>(
    product?.recipe.map((r) => ({ ingredientId: r.ingredientId, quantity: String(r.quantity).replace(".", ",") })) ?? [],
  );

  const byId = new Map(ingredients.map((i) => [i.id, i]));
  const unused = ingredients.filter((i) => !recipe.some((r) => r.ingredientId === i.id));
  const cost = Math.round(
    recipe.reduce((sum, r) => sum + (byId.get(r.ingredientId)?.unitCost ?? 0) * (parseDecimal(r.quantity) || 0), 0),
  );
  const priceNumber = Number(price) || 0;
  const margin = priceNumber > 0 ? Math.round(((priceNumber - cost) / priceNumber) * 100) : null;

  const recipeJson = JSON.stringify(
    recipe
      .filter((r) => r.ingredientId)
      .map((r) => ({ ingredientId: r.ingredientId, quantity: round3(parseDecimal(r.quantity) || 0) })),
  );

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <Card className="space-y-4 p-5">
        <h2 className="font-semibold">Información</h2>
        <TextField label="Nombre" name="name" defaultValue={product?.name} required error={errors.name} />
        <TextAreaField
          label="Descripción"
          name="description"
          defaultValue={product?.description ?? ""}
          error={errors.description}
        />
        <div className="grid grid-cols-2 gap-4">
          <TextField
            label="Precio (COP)"
            name="price"
            inputMode="numeric"
            value={price}
            onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))}
            required
            error={errors.price}
          />
          <SelectField
            label="Categoría"
            name="categoryId"
            defaultValue={product?.categoryId ?? ""}
            placeholder="Selecciona…"
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
            error={errors.categoryId}
          />
        </div>
        <CheckboxField
          label="Disponible para la venta"
          name="available"
          defaultChecked={product?.available ?? true}
        />
      </Card>

      <Card className="space-y-4 p-5">
        <div>
          <h2 className="font-semibold">Receta</h2>
          <p className="text-sm text-ink-700/80">
            Lo que lleva una porción: gramos de arroz y pescado, mililitros de salsa, unidades
            de nori (admite decimales, p. ej. 0,5 lámina). Se descuenta del inventario en cada venta.
          </p>
        </div>

        {recipe.length > 0 && (
          <ul className="space-y-2">
            {recipe.map((r, index) => {
              const ing = byId.get(r.ingredientId);
              return (
                <li key={index} className="flex items-end gap-2">
                  <label className="min-w-0 flex-1">
                    <span className="sr-only">Insumo {index + 1}</span>
                    <select
                      value={r.ingredientId}
                      onChange={(e) =>
                        setRecipe((rs) => rs.map((x, i) => (i === index ? { ...x, ingredientId: e.target.value } : x)))
                      }
                      className="block h-11 w-full rounded-lg border border-ink-900/15 bg-white px-2"
                    >
                      <option value="">Selecciona…</option>
                      {[...(ing ? [ing] : []), ...unused].map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex w-32 items-center rounded-lg border border-ink-900/15 bg-white pr-2 focus-within:border-brand-600">
                    <span className="sr-only">Cantidad</span>
                    <input
                      inputMode="decimal"
                      value={r.quantity}
                      onChange={(e) =>
                        setRecipe((rs) =>
                          rs.map((x, i) => (i === index ? { ...x, quantity: e.target.value.replace(/[^\d.,]/g, "") } : x)),
                        )
                      }
                      className="h-11 w-full min-w-0 rounded-lg px-2 focus:outline-none"
                    />
                    <span className="text-sm text-ink-700">{ing ? UNIT_LABEL[ing.unit] : ""}</span>
                  </label>
                  <Button
                    variant="ghost"
                    aria-label="Quitar insumo"
                    onClick={() => setRecipe((rs) => rs.filter((_, i) => i !== index))}
                  >
                    <TrashIcon className="size-4" />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
        {errors.recipe && <p className="text-sm text-red-700">{errors.recipe[0]}</p>}

        <Button
          variant="secondary"
          size="sm"
          disabled={unused.length === 0}
          onClick={() => setRecipe((rs) => [...rs, { ingredientId: "", quantity: "" }])}
        >
          <PlusIcon className="size-4" /> Agregar insumo
        </Button>

        <dl className="grid grid-cols-2 gap-3 rounded-lg bg-ink-900/[0.03] p-3 text-sm">
          <div>
            <dt className="text-ink-700/80">Costo estimado</dt>
            <dd className="font-semibold tabular-nums">{formatCOP(cost)}</dd>
          </div>
          <div>
            <dt className="text-ink-700/80">Margen bruto</dt>
            <dd className="font-semibold tabular-nums">{margin === null ? "—" : `${margin}%`}</dd>
          </div>
        </dl>
      </Card>

      <input type="hidden" name="recipe" value={recipeJson} />
      <div className="space-y-3 lg:col-span-2">
        {state.ok === false && <FormMessage state={state} />}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <LinkButton href="/productos" variant="secondary">
            Cancelar
          </LinkButton>
          <SubmitButton pending={pending}>{product ? "Guardar cambios" : "Crear producto"}</SubmitButton>
        </div>
      </div>
    </form>
  );
}
