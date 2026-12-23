import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, PageHeader, PageSkeleton } from "@/components/ui/primitives";
import { requirePermission } from "@/lib/auth/dal";
import { listCategories } from "@/server/products";
import { CategoryRow, NewCategoryForm } from "./category-forms";

export const metadata: Metadata = { title: "Categorías" };

export default function CategoriesPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/productos" className="text-sm font-medium text-brand-700 hover:underline">
        ← Menú
      </Link>
      <div className="mt-4">
        <PageHeader title="Categorías" description="El orden define cómo aparecen en el menú y en caja." />
      </div>
      <Suspense fallback={<PageSkeleton />}>
        <Categories />
      </Suspense>
    </div>
  );
}

async function Categories() {
  await requirePermission("products:manage");
  const categories = await listCategories();
  return (
    <div className="space-y-6">
      <Card className="p-4 sm:p-5">
        <h2 className="mb-3 font-semibold">Nueva categoría</h2>
        <NewCategoryForm />
      </Card>
      {categories.length > 0 && (
        <Card>
          <ul className="divide-y divide-ink-900/10">
            {categories.map((c) => (
              <CategoryRow
                key={c.id}
                category={{ id: c.id, name: c.name, sortOrder: c.sortOrder, products: c._count.products }}
              />
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
