import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { can, type Permission } from "@/domain/permissions";
import type { Role } from "@/domain/types";
import { readSession } from "./session";

/**
 * Data Access Layer de autenticación. Toda lectura del usuario actual pasa por
 * aquí: se valida la firma de la sesión y además se consulta la base de datos,
 * de modo que un usuario desactivado o con rol cambiado pierde acceso de
 * inmediato. Sólo se expone una vista reducida del usuario.
 */
export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await readSession();
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true, active: true },
  });
  if (!user || !user.active) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
});

/** Para páginas: redirige al login si no hay sesión válida. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Para páginas: además exige un permiso; si falta, vuelve al inicio. */
export async function requirePermission(permission: Permission): Promise<CurrentUser> {
  const user = await requireUser();
  if (!can(user.role, permission)) redirect("/?denied=1");
  return user;
}

/** Para Server Actions: devuelve null en vez de redirigir, para responder con un error. */
export async function authorize(permission: Permission): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  if (!user || !can(user.role, permission)) return null;
  return user;
}
