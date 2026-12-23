import "server-only";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import type { Role } from "@/domain/types";
import { DomainError } from "./errors";

const publicUser = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  active: true,
  createdAt: true,
} as const;

export function listUsers() {
  return db.user.findMany({ orderBy: [{ active: "desc" }, { name: "asc" }], select: publicUser });
}

export function getUser(id: string) {
  return db.user.findUnique({ where: { id }, select: publicUser });
}

let dummyHash: Promise<string> | undefined;

/** Valida credenciales. Devuelve el usuario sólo si está activo. */
export async function authenticate(email: string, password: string) {
  const user = await db.user.findUnique({ where: { email } });
  // Se compara aunque el usuario no exista para no revelar qué correos existen
  // por diferencia de tiempos de respuesta.
  dummyHash ??= hashPassword("katsu-dummy-password-0");
  const valid = await verifyPassword(password, user?.passwordHash ?? (await dummyHash));
  if (!user || !valid || !user.active) return null;
  return user;
}

export async function createUser(data: {
  name: string;
  email: string;
  phone?: string;
  role: Role;
  password: string;
}) {
  const { password, ...rest } = data;
  return db.user.create({
    data: { ...rest, passwordHash: await hashPassword(password) },
    select: publicUser,
  });
}

export async function updateUser(
  id: string,
  data: { name: string; email: string; phone?: string; role: Role; active: boolean },
  actorId: string,
) {
  const current = await db.user.findUnique({ where: { id } });
  if (!current) throw new DomainError("El usuario no existe.");

  if (id === actorId && (data.role !== current.role || !data.active)) {
    throw new DomainError("No puedes cambiar tu propio rol ni desactivarte.");
  }
  const losesAdmin =
    current.role === "ADMIN" && current.active && (data.role !== "ADMIN" || !data.active);
  if (losesAdmin) {
    const admins = await db.user.count({ where: { role: "ADMIN", active: true } });
    if (admins <= 1) throw new DomainError("Debe quedar al menos un administrador activo.");
  }

  return db.user.update({
    where: { id },
    data: { ...data, phone: data.phone ?? null },
    select: publicUser,
  });
}

export async function resetPassword(id: string, password: string) {
  await db.user.update({ where: { id }, data: { passwordHash: await hashPassword(password) } });
}

export async function updateProfile(id: string, data: { name: string; phone?: string }) {
  await db.user.update({ where: { id }, data: { name: data.name, phone: data.phone ?? null } });
}

export async function changePassword(id: string, currentPassword: string, newPassword: string) {
  const user = await db.user.findUnique({ where: { id } });
  if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
    throw new DomainError("La contraseña actual no es correcta.");
  }
  await db.user.update({
    where: { id },
    data: { passwordHash: await hashPassword(newPassword) },
  });
}
