import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/ui/primitives";
import { requirePermission } from "@/lib/auth/dal";
import { getMenu } from "@/server/products";
import { PointOfSale } from "./point-of-sale";

export const metadata: Metadata = { title: "Nuevo pedido" };

export default function NewOrderPage() {
  return (
    <>
      <PageHeader title="Nuevo pedido" description="Agrega productos y completa los datos del pedido." />
      <Suspense fallback={<PageSkeleton />}>
        <NewOrder />
      </Suspense>
    </>
  );
}

async function NewOrder() {
  await requirePermission("orders:create");
  const menu = await getMenu();
  return <PointOfSale menu={menu} />;
}
