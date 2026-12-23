import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState, PageHeader, PageSkeleton } from "@/components/ui/primitives";
import { LinkButton } from "@/components/ui/button";
import { requirePermission } from "@/lib/auth/dal";
import { saveProductAction } from "@/server/actions/products";
import { listIngredients } from "@/server/inventory";
import { listCategories } from "@/server/products";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Nuevo producto" };

export default function NewProductPage() {
  return (
    <>
      <PageHeader title="Nuevo producto" />
      <Suspense fallback={<PageSkeleton />}>
        <NewProduct />
      </Suspense>
    </>
  );
}

async function NewProduct() {
  await requirePermission("products:manage");
  const [categories, ingredients] = await Promise.all([listCategories(), listIngredients()]);

  if (categories.length === 0) {
    return (
      <EmptyState
        title="Primero crea una categoría"
        description="Cada producto pertenece a una categoría (Rolls, Pokes, Bebidas…)."
        action={<LinkButton href="/productos/categorias">Ir a categorías</LinkButton>}
      />
    );
  }
  return (
    <ProductForm
      action={saveProductAction.bind(null, null)}
      categories={categories}
      ingredients={ingredients}
    />
  );
}
