import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/ui/primitives";
import { requirePermission } from "@/lib/auth/dal";
import { saveIngredientAction } from "@/server/actions/inventory";
import { fromBase, MAIN_UNIT } from "@/domain/units";
import { getIngredient } from "@/server/inventory";
import { IngredientForm } from "../../ingredient-form";

export const metadata: Metadata = { title: "Editar insumo" };

export default function EditIngredientPage({ params }: PageProps<"/inventario/[id]/editar">) {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Editar insumo" />
      <Suspense fallback={<PageSkeleton />}>
        <EditIngredient params={params} />
      </Suspense>
    </div>
  );
}

async function EditIngredient({ params }: Pick<PageProps<"/inventario/[id]/editar">, "params">) {
  await requirePermission("inventory:manage");
  const { id } = await params;
  const ingredient = await getIngredient(id);
  if (!ingredient) notFound();
  const factor = MAIN_UNIT[ingredient.unit].factor;
  // Los valores se muestran como se escriben: coma decimal (es-CO).
  const show = (n: number) => String(n).replace(".", ",");
  return (
    <IngredientForm
      action={saveIngredientAction.bind(null, id)}
      cancelHref={`/inventario/${id}`}
      unitLocked={ingredient.movements.length > 0}
      ingredient={{
        name: ingredient.name,
        unit: ingredient.unit,
        minStock: show(fromBase(ingredient.minStock, factor)),
        unitCost: show(Math.round(ingredient.unitCost * factor * 100) / 100),
        presentationName: ingredient.presentation?.name ?? "",
        presentationSize: ingredient.presentation ? show(ingredient.presentation.size) : "",
      }}
    />
  );
}
