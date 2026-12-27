import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/ui/primitives";
import { requirePermission } from "@/lib/auth/dal";
import { getMenu } from "@/server/products";
import { listTablesForOrder } from "@/server/tables";
import { PointOfSale } from "./point-of-sale";

export const metadata: Metadata = { title: "Nuevo pedido" };

export default function NewOrderPage({ searchParams }: PageProps<"/pedidos/nuevo">) {
  return (
    <>
      <PageHeader title="Nuevo pedido" description="Agrega productos y completa los datos del pedido." />
      <Suspense fallback={<PageSkeleton />}>
        <NewOrder searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function NewOrder({ searchParams }: Pick<PageProps<"/pedidos/nuevo">, "searchParams">) {
  await requirePermission("orders:create");
  const [menu, tables, { mesa }] = await Promise.all([getMenu(), listTablesForOrder(), searchParams]);
  const initialTableId = typeof mesa === "string" && tables.some((t) => t.id === mesa) ? mesa : undefined;
  return <PointOfSale menu={menu} tables={tables} initialTableId={initialTableId} />;
}
