import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PlusIcon } from "@/components/icons";
import { LinkButton } from "@/components/ui/button";
import { Badge, Card, PageHeader, PageSkeleton } from "@/components/ui/primitives";
import { ROLE_LABEL } from "@/domain/labels";
import { requirePermission } from "@/lib/auth/dal";
import { listUsers } from "@/server/users";

export const metadata: Metadata = { title: "Equipo" };

export default function UsersPage() {
  return (
    <>
      <PageHeader
        title="Equipo"
        description="Cuentas del personal y su rol en la aplicación."
        actions={
          <LinkButton href="/usuarios/nuevo">
            <PlusIcon /> Nuevo usuario
          </LinkButton>
        }
      />
      <Suspense fallback={<PageSkeleton />}>
        <Users />
      </Suspense>
      <RolesHelp />
    </>
  );
}

async function Users() {
  await requirePermission("users:manage");
  const users = await listUsers();
  return (
    <Card>
      <ul className="divide-y divide-ink-900/10">
        {users.map((u) => (
          <li key={u.id}>
            <Link
              href={`/usuarios/${u.id}`}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-ink-900/[0.02]"
            >
              <span
                aria-hidden="true"
                className="grid size-10 place-items-center rounded-full bg-brand-50 font-semibold text-brand-700"
              >
                {u.name.charAt(0).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1 basis-40">
                <span className="block font-medium">{u.name}</span>
                <span className="block truncate text-sm text-ink-700/70">{u.email}</span>
              </span>
              <Badge tone={u.role === "ADMIN" ? "brand" : "neutral"}>{ROLE_LABEL[u.role]}</Badge>
              {!u.active && <Badge tone="red">Inactivo</Badge>}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function RolesHelp() {
  const roles = [
    ["Administrador", "Acceso total: menú, inventario, costos y equipo."],
    ["Caja", "Crea y cobra pedidos, puede cancelarlos y consulta inventario."],
    ["Mesero", "Toma pedidos y los marca como entregados."],
    ["Cocina", "Prepara pedidos y registra compras y mermas de insumos."],
  ];
  return (
    <section aria-labelledby="roles" className="mt-8">
      <h2 id="roles" className="mb-3 font-semibold">Roles</h2>
      <dl className="grid gap-3 sm:grid-cols-2">
        {roles.map(([name, desc]) => (
          <div key={name} className="rounded-xl bg-white/60 p-4 ring-1 ring-ink-900/10">
            <dt className="font-medium">{name}</dt>
            <dd className="text-sm text-ink-700/80">{desc}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
