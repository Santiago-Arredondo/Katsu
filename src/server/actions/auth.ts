"use server";

import { redirect } from "next/navigation";
import { fromZodError, failure, formToObject, type ActionState } from "@/lib/action-state";
import { createSession, deleteSession } from "@/lib/auth/session";
import { loginSchema } from "@/lib/validation";
import { authenticate } from "../users";

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const raw = formToObject(formData);
  const values = { email: raw.email ?? "" };
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return { ...fromZodError(parsed.error), values };

  const user = await authenticate(parsed.data.email, parsed.data.password);
  if (!user) return { ...failure("Correo o contraseña incorrectos."), values };

  await createSession(user.id);
  redirect(user.role === "KITCHEN" ? "/cocina" : "/");
}

export async function logoutAction(): Promise<void> {
  await deleteSession();
  redirect("/login");
}
