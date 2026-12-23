"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authorize } from "@/lib/auth/dal";
import { can } from "@/domain/permissions";
import {
  failure,
  fromZodError,
  formToObject,
  success,
  type ActionState,
} from "@/lib/action-state";
import { ingredientSchema, movementSchema } from "@/lib/validation";
import {
  createIngredient,
  registerMovement,
  setIngredientActive,
  updateIngredient,
} from "../inventory";
import { handleActionError, NO_PERMISSION } from "./helpers";

const DUPLICATE = "Ya existe un insumo con ese nombre.";

export async function saveIngredientAction(
  ingredientId: string | null,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await authorize("inventory:manage"))) return failure(NO_PERMISSION);

  const parsed = ingredientSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  let id = ingredientId;
  try {
    if (ingredientId) await updateIngredient(ingredientId, parsed.data);
    else id = (await createIngredient(parsed.data)).id;
  } catch (error) {
    return handleActionError(error, { unique: DUPLICATE });
  }
  revalidatePath("/", "layout");
  redirect(`/inventario/${id}`);
}

export async function registerMovementAction(
  ingredientId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await authorize("inventory:move");
  if (!user) return failure(NO_PERMISSION);

  const raw = formToObject(formData);
  // Sólo quien administra el inventario puede modificar costos.
  const mayChangeCost = can(user.role, "inventory:manage");
  const parsed = movementSchema.safeParse({
    ...raw,
    unitCost: mayChangeCost && raw.unitCost ? raw.unitCost : undefined,
  });
  if (!parsed.success) return fromZodError(parsed.error);

  try {
    await registerMovement(ingredientId, parsed.data, user.id);
  } catch (error) {
    return handleActionError(error);
  }
  revalidatePath("/", "layout");
  return success("Movimiento registrado.");
}

export async function setIngredientActiveAction(
  ingredientId: string,
  active: boolean,
): Promise<ActionState> {
  if (!(await authorize("inventory:manage"))) return failure(NO_PERMISSION);
  try {
    await setIngredientActive(ingredientId, active);
  } catch (error) {
    return handleActionError(error);
  }
  revalidatePath("/", "layout");
  return success(active ? "Insumo restaurado." : "Insumo archivado.");
}
