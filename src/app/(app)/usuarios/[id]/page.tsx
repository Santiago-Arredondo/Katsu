import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/ui/primitives";
import { requirePermission } from "@/lib/auth/dal";
import { formatDateTime } from "@/lib/format";
import { resetPasswordAction, updateUserAction } from "@/server/actions/users";
import { getUser } from "@/server/users";
import { EditUserForm, ResetPasswordForm } from "../user-forms";

export const metadata: Metadata = { title: "Editar usuario" };

export default function EditUserPage({ params }: PageProps<"/usuarios/[id]">) {
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/usuarios" className="text-sm font-medium text-brand-700 hover:underline">
        ← Equipo
      </Link>
      <Suspense fallback={<PageSkeleton />}>
        <EditUser params={params} />
      </Suspense>
    </div>
  );
}

async function EditUser({ params }: Pick<PageProps<"/usuarios/[id]">, "params">) {
  const actor = await requirePermission("users:manage");
  const { id } = await params;
  const user = await getUser(id);
  if (!user) notFound();

  return (
    <>
      <div className="mt-4">
        <PageHeader title={user.name} description={`Miembro desde ${formatDateTime(user.createdAt)}`} />
      </div>
      <div className="space-y-6">
        <EditUserForm
          action={updateUserAction.bind(null, user.id)}
          user={{ name: user.name, email: user.email, phone: user.phone, role: user.role, active: user.active }}
          isSelf={actor.id === user.id}
        />
        {actor.id !== user.id && <ResetPasswordForm action={resetPasswordAction.bind(null, user.id)} />}
      </div>
    </>
  );
}
