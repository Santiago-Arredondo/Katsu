import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PlusIcon } from "@/components/icons";
import { LinkButton } from "@/components/ui/button";
import { Badge, Card, EmptyState, PageHeader, PageSkeleton } from "@/components/ui/primitives";
import { can } from "@/domain/permissions";
import { requirePermission } from "@/lib/auth/dal";
import { formatCOP, formatQuantity } from "@/lib/format";
import { listProducts } from "@/server/products";
import { AvailabilityToggle } from "./availability-toggle";

export const metadata: Metadata = { title: "Menú" };

export default function ProductsPage({ searchParams }: PageProps<"/productos">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Products searchParams={searchParams} />
    </Suspense>
  );
}

async function Products({ searchParams }: Pick<PageProps<"/productos">, "searchParams">) {
  const user = await requirePermission("products:view");
  const manage = can(user.role, "products:manage");
  const showArchived = manage && (await searchParams).archivados === "1";
  const products = await listProducts({ includeArchived: showArchived });

  const groups = new Map<string, { name: string; items: typeof products }>();
  for (const p of products) {
    const g = groups.get(p.category.id) ?? { name: p.category.name, items: [] };
    g.items.push(p);
    groups.set(p.category.id, g);
  }

  return (
    <>
      <PageHeader
        title="Menú"
        description={manage ? "Productos, precios, recetas y disponibilidad." : "Productos y precios del menú."}
        actions={
          manage && (
            <>
              <LinkButton
                href={showArchived ? "/productos" : "/productos?archivados=1"}
                variant="ghost"
              >
                {showArchived ? "Ocultar archivados" : "Ver archivados"}
              </LinkButton>
              <LinkButton href="/productos/categorias" variant="secondary">
                Categorías
              </LinkButton>
              <LinkButton href="/productos/nuevo">
                <PlusIcon /> Nuevo producto
              </LinkButton>
            </>
          )
        }
      />

      {products.length === 0 ? (
        <EmptyState
          title="Aún no hay productos"
          description={manage ? "Crea primero una categoría y luego tus productos." : undefined}
        />
      ) : (
        <div className="space-y-8">
          {[...groups.entries()].map(([id, group]) => (
            <section key={id} aria-labelledby={`cat-${id}`}>
              <h2 id={`cat-${id}`} className="mb-3 text-lg font-semibold">
                {group.name} <span className="text-sm font-normal text-ink-700/70">({group.items.length})</span>
              </h2>
              <Card>
                <ul className="divide-y divide-ink-900/10">
                  {group.items.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                      <div className="min-w-0 flex-1 basis-48">
                        {manage ? (
                          <Link href={`/productos/${p.id}`} className="font-medium hover:underline">
                            {p.name}
                          </Link>
                        ) : (
                          <span className="font-medium">{p.name}</span>
                        )}
                        {p.description && (
                          <p className="truncate text-sm text-ink-700/80">{p.description}</p>
                        )}
                        {manage && p.recipe.length > 0 && (
                          <p className="mt-0.5 text-xs text-ink-700/70">
                            <span className="sr-only">Receta: </span>
                            {p.recipe.map((r) => `${formatQuantity(r.quantity, r.unit)} ${r.name.toLocaleLowerCase("es")}`).join(" · ")}
                          </p>
                        )}
                      </div>
                      {!p.active && <Badge tone="red">Archivado</Badge>}
                      {manage && p.active && p.recipe.length === 0 && <Badge tone="amber">Sin receta</Badge>}
                      <span className="w-24 text-right font-semibold tabular-nums">{formatCOP(p.price)}</span>
                      {manage ? (
                        <AvailabilityToggle productId={p.id} available={p.available} name={p.name} />
                      ) : (
                        <Badge tone={p.available ? "green" : "neutral"}>
                          {p.available ? "Disponible" : "Agotado"}
                        </Badge>
                      )}
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
