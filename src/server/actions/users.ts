"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authorize, getCurrentUser } from "@/lib/auth/dal";
import {
  failure,
  fromZodError,
  formToObject,
  success,
  type ActionState,
} from "@/lib/action-state";
import {
  changePasswordSchema,
  profileSchema,
  resetPasswordSchema,
  userCreateSchema,
  userUpdateSchema,
} from "@/lib/validation";
import {
  changePassword,
  createUser,
  resetPassword,
  updateProfile,
  updateUser,
} from "../users";
import { handleActionError, NO_PERMISSION } from "./helpers";

const DUPLICATE_EMAIL = "Ya existe un usuario con ese correo.";

export async function createUserAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await authorize("users:manage"))) return failure(NO_PERMISSION);

  const parsed = userCreateSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  try {
    await createUser(parsed.data);
  } catch (error) {
    return handleActionError(error, { unique: DUPLICATE_EMAIL });
  }
  revalidatePath("/usuarios");
  redirect("/usuarios");
}

export async function updateUserAction(
  userId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await authorize("users:manage");
  if (!actor) return failure(NO_PERMISSION);

  const parsed = userUpdateSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  try {
    await updateUser(userId, parsed.data, actor.id);
  } catch (error) {
    return handleActionError(error, { unique: DUPLICATE_EMAIL });
  }
  revalidatePath("/usuarios");
  return success("Usuario actualizado.");
}

export async function resetPasswordAction(
  userId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await authorize("users:manage"))) return failure(NO_PERMISSION);

  const parsed = resetPasswordSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  try {
    await resetPassword(userId, parsed.data.password);
  } catch (error) {
    return handleActionError(error);
  }
  return success("Contraseña restablecida.");
}

export async function updateProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return failure(NO_PERMISSION);

  const parsed = profileSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  try {
    await updateProfile(user.id, parsed.data);
  } catch (error) {
    return handleActionError(error);
  }
  revalidatePath("/", "layout");
  return success("Perfil actualizado.");
}

export async function changePasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return failure(NO_PERMISSION);

  const parsed = changePasswordSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  try {
    await changePassword(user.id, parsed.data.currentPassword, parsed.data.newPassword);
  } catch (error) {
    return handleActionError(error);
  }
  return success("Contraseña actualizada.");
}
