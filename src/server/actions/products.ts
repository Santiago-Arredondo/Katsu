"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authorize } from "@/lib/auth/dal";
import {
  failure,
  fromZodError,
  formToObject,
  success,
  type ActionState,
} from "@/lib/action-state";
import { categorySchema, productSchema } from "@/lib/validation";
import {
  createCategory,
  createProduct,
  deleteCategory,
  setProductActive,
  setProductAvailable,
  updateCategory,
  updateProduct,
} from "../products";
import { handleActionError, NO_PERMISSION } from "./helpers";

const DUPLICATE_PRODUCT = "Ya existe un producto con ese nombre.";
const DUPLICATE_CATEGORY = "Ya existe una categoría con ese nombre.";

export async function saveProductAction(
  productId: string | null,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await authorize("products:manage"))) return failure(NO_PERMISSION);

  const parsed = productSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  try {
    if (productId) await updateProduct(productId, parsed.data);
    else await createProduct(parsed.data);
  } catch (error) {
    return handleActionError(error, { unique: DUPLICATE_PRODUCT });
  }
  revalidatePath("/", "layout");
  redirect("/productos");
}

export async function toggleProductAvailableAction(
  productId: string,
  available: boolean,
): Promise<ActionState> {
  if (!(await authorize("products:manage"))) return failure(NO_PERMISSION);
  try {
    await setProductAvailable(productId, available);
  } catch (error) {
    return handleActionError(error);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setProductActiveAction(
  productId: string,
  active: boolean,
): Promise<ActionState> {
  if (!(await authorize("products:manage"))) return failure(NO_PERMISSION);
  try {
    await setProductActive(productId, active);
  } catch (error) {
    return handleActionError(error);
  }
  revalidatePath("/", "layout");
  return success(active ? "Producto restaurado." : "Producto archivado.");
}

export async function saveCategoryAction(
  categoryId: string | null,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await authorize("products:manage"))) return failure(NO_PERMISSION);

  const parsed = categorySchema.safeParse(formToObject(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  try {
    if (categoryId) await updateCategory(categoryId, parsed.data);
    else await createCategory(parsed.data);
  } catch (error) {
    return handleActionError(error, { unique: DUPLICATE_CATEGORY });
  }
  revalidatePath("/", "layout");
  return success(categoryId ? "Categoría actualizada." : "Categoría creada.");
}

export async function deleteCategoryAction(categoryId: string): Promise<ActionState> {
  if (!(await authorize("products:manage"))) return failure(NO_PERMISSION);
  try {
    await deleteCategory(categoryId);
  } catch (error) {
    return handleActionError(error);
  }
  revalidatePath("/", "layout");
  return success("Categoría eliminada.");
}
