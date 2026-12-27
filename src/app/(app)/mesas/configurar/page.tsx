import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, PageHeader, PageSkeleton } from "@/components/ui/primitives";
import { requirePermission } from "@/lib/auth/dal";
import { listTables } from "@/server/tables";
import { NewTableForm, TableRow } from "./table-forms";

export const metadata: Metadata = { title: "Configurar mesas" };

export default function ConfigureTablesPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/mesas" className="text-sm font-medium text-brand-700 hover:underline">
        ← Mesas
      </Link>
      <div className="mt-4">
        <PageHeader
          title="Configurar mesas"
          description="Número, puestos y zona de cada mesa. Las mesas desactivadas no aparecen en el salón ni en caja."
        />
      </div>
      <Suspense fallback={<PageSkeleton />}>
        <Tables />
      </Suspense>
    </div>
  );
}

async function Tables() {
  await requirePermission("tables:manage");
  const tables = await listTables();
  const nextNumber = Math.max(0, ...tables.map((t) => t.number)) + 1;
  return (
    <div className="space-y-6">
      <Card className="p-4 sm:p-5">
        <h2 className="mb-3 font-semibold">Nueva mesa</h2>
        <NewTableForm nextNumber={nextNumber} />
      </Card>
      {tables.length > 0 && (
        <Card>
          <ul className="divide-y divide-ink-900/10">
            {tables.map((t) => (
              <TableRow
                key={t.id}
                table={{ id: t.id, number: t.number, seats: t.seats, zone: t.zone, active: t.active, status: t.status }}
              />
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
