import type { Metadata } from "next";
import { Suspense } from "react";
import { LogoutIcon, UsersIcon } from "@/components/icons";
import { Button, LinkButton } from "@/components/ui/button";
import { Badge, PageHeader, PageSkeleton } from "@/components/ui/primitives";
import { ROLE_LABEL } from "@/domain/labels";
import { can } from "@/domain/permissions";
import { requireUser } from "@/lib/auth/dal";
import { logoutAction } from "@/server/actions/auth";
import { getUser } from "@/server/users";
import { ChangePasswordForm, ProfileForm } from "./profile-forms";

export const metadata: Metadata = { title: "Mi perfil" };

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Mi perfil" />
      <Suspense fallback={<PageSkeleton />}>
        <Profile />
      </Suspense>
    </div>
  );
}

async function Profile() {
  const current = await requireUser();
  const user = await getUser(current.id);
  if (!user) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-ink-700">{user.email}</span>
        <Badge tone="brand">{ROLE_LABEL[user.role]}</Badge>
      </div>

      <ProfileForm user={{ name: user.name, phone: user.phone }} />
      <ChangePasswordForm />

      {/* En móvil, accesos que no caben en la barra inferior. */}
      <div className="flex flex-col gap-2 lg:hidden">
        {can(user.role, "users:manage") && (
          <LinkButton href="/usuarios" variant="secondary" size="lg">
            <UsersIcon /> Gestionar equipo
          </LinkButton>
        )}
        <form action={logoutAction}>
          <Button type="submit" variant="secondary" size="lg" className="w-full text-red-700">
            <LogoutIcon /> Cerrar sesión
          </Button>
        </form>
      </div>
    </div>
  );
}
