"use server";

import { revalidatePath } from "next/cache";
import { authorize } from "@/lib/auth/dal";
import { failure, fromZodError, formToObject, success, type ActionState } from "@/lib/action-state";
import { tableSchema, tableStatusSchema } from "@/lib/validation";
import { changeTableStatus, createTable, setTableActive, updateTable } from "../tables";
import { handleActionError, NO_PERMISSION } from "./helpers";

const DUPLICATE_TABLE = "Ya existe una mesa con ese número.";

export async function changeTableStatusAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await authorize("tables:operate"))) return failure(NO_PERMISSION);

  const parsed = tableStatusSchema.safeParse(formToObject(formData));
  if (!parsed.success) return failure("Solicitud no válida.");
  if (parsed.data.to === "RESERVED" && !parsed.data.reservationNote) {
    return {
      ok: false,
      message: "Revisa los campos marcados.",
      fieldErrors: { reservationNote: ["Indica a nombre de quién y la hora"] },
    };
  }

  try {
    await changeTableStatus(parsed.data);
  } catch (error) {
    return handleActionError(error);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveTableAction(
  tableId: string | null,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await authorize("tables:manage"))) return failure(NO_PERMISSION);

  const parsed = tableSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fromZodError(parsed.error);

  try {
    if (tableId) await updateTable(tableId, parsed.data);
    else await createTable(parsed.data);
  } catch (error) {
    return handleActionError(error, { unique: DUPLICATE_TABLE });
  }
  revalidatePath("/", "layout");
  return success(tableId ? "Mesa actualizada." : "Mesa creada.");
}

export async function setTableActiveAction(tableId: string, active: boolean): Promise<ActionState> {
  if (!(await authorize("tables:manage"))) return failure(NO_PERMISSION);
  try {
    await setTableActive(tableId, active);
  } catch (error) {
    return handleActionError(error);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
