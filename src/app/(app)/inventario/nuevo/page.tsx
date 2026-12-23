import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/ui/primitives";
import { requirePermission } from "@/lib/auth/dal";
import { saveIngredientAction } from "@/server/actions/inventory";
import { IngredientForm } from "../ingredient-form";

export const metadata: Metadata = { title: "Nuevo insumo" };

export default function NewIngredientPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Nuevo insumo" />
      <Suspense fallback={<PageSkeleton />}>
        <NewIngredient />
      </Suspense>
    </div>
  );
}

async function NewIngredient() {
  await requirePermission("inventory:manage");
  return <IngredientForm action={saveIngredientAction.bind(null, null)} cancelHref="/inventario" />;
}
