import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PlusIcon } from "@/components/icons";
import { LinkButton } from "@/components/ui/button";
import { Badge, Card, EmptyState, PageHeader, PageSkeleton } from "@/components/ui/primitives";
import { inventoryValue, isLowStock } from "@/domain/inventory";
import { can } from "@/domain/permissions";
import { requirePermission } from "@/lib/auth/dal";
import { cn } from "@/lib/cn";
import { formatCOP, formatQuantity } from "@/lib/format";
import { listIngredients } from "@/server/inventory";

export const metadata: Metadata = { title: "Inventario" };

export default function InventoryPage({ searchParams }: PageProps<"/inventario">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Inventory searchParams={searchParams} />
    </Suspense>
  );
}

async function Inventory({ searchParams }: Pick<PageProps<"/inventario">, "searchParams">) {
  const user = await requirePermission("inventory:view");
  const manage = can(user.role, "inventory:manage");
  const { filtro } = await searchParams;
  const onlyLow = filtro === "bajo";
  const showArchived = manage && filtro === "archivados";

  const all = await listIngredients({ includeArchived: showArchived });
  const active = all.filter((i) => i.active);
  const lowCount = active.filter(isLowStock).length;
  const items = showArchived
    ? all.filter((i) => !i.active)
    : onlyLow
      ? active.filter(isLowStock)
      : active;

  const tabs = [
    { href: "/inventario", label: "Todos", current: !onlyLow && !showArchived },
    { href: "/inventario?filtro=bajo", label: `Por reabastecer (${lowCount})`, current: onlyLow },
    ...(manage ? [{ href: "/inventario?filtro=archivados", label: "Archivados", current: showArchived }] : []),
  ];

  return (
    <>
      <PageHeader
        title="Inventario"
        description="Insumos, existencias y alertas de stock mínimo."
        actions={
          manage && (
            <LinkButton href="/inventario/nuevo">
              <PlusIcon /> Nuevo insumo
            </LinkButton>
          )
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:max-w-md">
        <Card className="p-4">
          <p className="text-sm text-ink-700/80">Insumos activos</p>
          <p className="text-xl font-semibold tabular-nums">{active.length}</p>
        </Card>
        {manage && (
          <Card className="p-4">
            <p className="text-sm text-ink-700/80">Valor del inventario</p>
            <p className="text-xl font-semibold tabular-nums">{formatCOP(inventoryValue(active))}</p>
          </Card>
        )}
      </div>

      <nav aria-label="Filtros" className="-mx-4 mb-4 overflow-x-auto px-4">
        <ul className="flex gap-2">
          {tabs.map((t) => (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={t.current ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap",
                  t.current
                    ? "border-ink-900 bg-ink-900 text-white"
                    : "border-ink-900/15 bg-white hover:bg-ink-900/5",
                )}
              >
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {items.length === 0 ? (
        <EmptyState
          title={onlyLow ? "Ningún insumo está bajo el mínimo" : "No hay insumos"}
          description={manage && !onlyLow ? "Registra los insumos que usa la cocina: arroz, salmón, nori…" : undefined}
        />
      ) : (
        <Card>
          <ul className="divide-y divide-ink-900/10">
            {items.map((i) => {
              const low = i.active && isLowStock(i);
              return (
                <li key={i.id}>
                  <Link
                    href={`/inventario/${i.id}`}
                    className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-ink-900/[0.02]"
                  >
                    <span className="min-w-0 flex-1 basis-40 font-medium">{i.name}</span>
                    {low && <Badge tone="amber">Bajo mínimo</Badge>}
                    <span className="text-sm text-ink-700/70 tabular-nums">
                      mín. {formatQuantity(i.minStock, i.unit)}
                    </span>
                    <span className={cn("w-28 text-right font-semibold tabular-nums", low && "text-amber-700")}>
                      {formatQuantity(i.stock, i.unit)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </>
  );
}
