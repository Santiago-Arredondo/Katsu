import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LinkButton } from "@/components/ui/button";
import { Badge, Card, EmptyState, PageSkeleton } from "@/components/ui/primitives";
import { isLowStock } from "@/domain/inventory";
import { MAIN_UNIT } from "@/domain/units";
import { MOVEMENT_LABEL } from "@/domain/labels";
import { can } from "@/domain/permissions";
import { requirePermission } from "@/lib/auth/dal";
import { cn } from "@/lib/cn";
import { formatCOP, formatDateTime, formatQuantity } from "@/lib/format";
import { getIngredient } from "@/server/inventory";
import { ArchiveIngredientButton, MovementForm } from "./ingredient-actions";

export const metadata: Metadata = { title: "Insumo" };

export default function IngredientPage({ params }: PageProps<"/inventario/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Ingredient params={params} />
    </Suspense>
  );
}

async function Ingredient({ params }: Pick<PageProps<"/inventario/[id]">, "params">) {
  const user = await requirePermission("inventory:view");
  const { id } = await params;
  const ingredient = await getIngredient(id);
  if (!ingredient) notFound();

  const manage = can(user.role, "inventory:manage");
  const canMove = can(user.role, "inventory:move") && ingredient.active;
  const low = isLowStock(ingredient);

  return (
    <>
      <Link href="/inventario" className="text-sm font-medium text-brand-700 hover:underline">
        ← Inventario
      </Link>

      <div className="mt-4 mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold text-ink-950 sm:text-3xl">{ingredient.name}</h1>
            {!ingredient.active && <Badge tone="red">Archivado</Badge>}
            {ingredient.active && low && <Badge tone="amber">Bajo mínimo</Badge>}
          </div>
          {ingredient.presentation && (
            <p className="mt-1 text-sm text-ink-700/80">
              Se compra por {ingredient.presentation.name} (
              {formatQuantity(ingredient.presentation.size, ingredient.unit)})
            </p>
          )}
        </div>
        {manage && (
          <div className="flex gap-2">
            <ArchiveIngredientButton ingredientId={ingredient.id} active={ingredient.active} />
            <LinkButton href={`/inventario/${ingredient.id}/editar`} variant="secondary">
              Editar
            </LinkButton>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[20rem_1fr] lg:items-start">
        <div className="space-y-4">
          <Card className={cn("p-5", low && ingredient.active && "border-amber-300")}>
            <p className="text-sm text-ink-700/80">Stock actual</p>
            <p className="text-3xl font-semibold tabular-nums">{formatQuantity(ingredient.stock, ingredient.unit)}</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-ink-700/70">Mínimo</dt>
                <dd className="font-medium tabular-nums">{formatQuantity(ingredient.minStock, ingredient.unit)}</dd>
              </div>
              {manage && (
                <>
                  <div>
                    <dt className="text-ink-700/70">Valor</dt>
                    <dd className="font-medium tabular-nums">
                      {formatCOP(Math.round(ingredient.stock * ingredient.unitCost))}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-ink-700/70">Costo</dt>
                    <dd className="font-medium tabular-nums">
                      {formatCOP(ingredient.unitCost * MAIN_UNIT[ingredient.unit].factor)} por{" "}
                      {MAIN_UNIT[ingredient.unit].label}
                    </dd>
                  </div>
                </>
              )}
            </dl>
          </Card>

          {canMove && (
            <Card className="p-5">
              <h2 className="mb-3 font-semibold">Registrar movimiento</h2>
              <MovementForm
                ingredientId={ingredient.id}
                unit={ingredient.unit}
                presentation={ingredient.presentation}
                canSetCost={manage}
              />
            </Card>
          )}

          {ingredient.usedIn.length > 0 && (
            <Card className="p-5">
              <h2 className="mb-3 font-semibold">Se usa en</h2>
              <ul className="space-y-2 text-sm">
                {ingredient.usedIn.map((r) => (
                  <li key={r.productId} className="flex justify-between gap-3">
                    <Link href={`/productos/${r.productId}`} className="hover:underline">
                      {r.productName}
                    </Link>
                    <span className="tabular-nums text-ink-700">
                      {formatQuantity(r.quantity, ingredient.unit)} por porción
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <Card className="overflow-hidden">
          <h2 className="px-5 pt-5 pb-3 font-semibold">Últimos movimientos</h2>
          {ingredient.movements.length === 0 ? (
            <div className="p-5 pt-0">
              <EmptyState title="Sin movimientos todavía" />
            </div>
          ) : (
            <ul className="divide-y divide-ink-900/10">
              {ingredient.movements.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm">
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="font-medium">{MOVEMENT_LABEL[m.type]}</p>
                    <p className="text-ink-700/70">
                      {formatDateTime(m.createdAt)} · {m.userName}
                      {m.note && ` · ${m.note}`}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "font-semibold tabular-nums",
                      m.quantity > 0 ? "text-emerald-700" : "text-red-700",
                    )}
                  >
                    {m.quantity > 0 ? "+" : "−"}
                    {formatQuantity(Math.abs(m.quantity), ingredient.unit)}
                  </span>
                  <span className="w-28 text-right text-ink-700/70 tabular-nums">
                    → {formatQuantity(m.stockAfter, ingredient.unit)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
