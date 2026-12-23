import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/ui/primitives";
import { requirePermission } from "@/lib/auth/dal";
import { createUserAction } from "@/server/actions/users";
import { CreateUserForm } from "../user-forms";

export const metadata: Metadata = { title: "Nuevo usuario" };

export default function NewUserPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Nuevo usuario" />
      <Suspense fallback={<PageSkeleton />}>
        <NewUser />
      </Suspense>
    </div>
  );
}

async function NewUser() {
  await requirePermission("users:manage");
  return <CreateUserForm action={createUserAction} />;
}
