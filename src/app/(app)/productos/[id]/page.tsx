import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/ui/primitives";
import { requirePermission } from "@/lib/auth/dal";
import { saveProductAction } from "@/server/actions/products";
import { listIngredients } from "@/server/inventory";
import { getProduct, listCategories } from "@/server/products";
import { ProductForm } from "../product-form";
import { ArchiveProductButton } from "./archive-button";

export const metadata: Metadata = { title: "Editar producto" };

export default function EditProductPage({ params }: PageProps<"/productos/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditProduct params={params} />
    </Suspense>
  );
}

async function EditProduct({ params }: Pick<PageProps<"/productos/[id]">, "params">) {
  await requirePermission("products:manage");
  const { id } = await params;
  const [product, categories, ingredients] = await Promise.all([
    getProduct(id),
    listCategories(),
    listIngredients(),
  ]);
  if (!product) notFound();

  // Si un insumo de la receta fue archivado, se mantiene visible en el editor.
  const options = [
    ...ingredients,
    ...product.recipe.map((r) => r.ingredient).filter((i) => !i.active),
  ].map(({ id, name, unit, unitCost }) => ({ id, name, unit, unitCost }));

  return (
    <>
      <Link href="/productos" className="text-sm font-medium text-brand-700 hover:underline">
        ← Menú
      </Link>
      <div className="mt-4">
        <PageHeader
          title={product.name}
          actions={<ArchiveProductButton productId={product.id} active={product.active} />}
        />
      </div>
      <ProductForm
        action={saveProductAction.bind(null, product.id)}
        categories={categories}
        ingredients={options}
        product={{
          name: product.name,
          description: product.description,
          price: product.price,
          categoryId: product.categoryId,
          available: product.available,
          recipe: product.recipe.map((r) => ({ ingredientId: r.ingredientId, quantity: r.quantity })),
        }}
      />
    </>
  );
}
