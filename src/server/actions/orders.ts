"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authorize } from "@/lib/auth/dal";
import { failure, fromZodError, formToObject, type ActionState } from "@/lib/action-state";
import { orderSchema } from "@/lib/validation";
import { OrderStatus } from "@/domain/types";
import { changeOrderStatus, createOrder } from "../orders";
import { handleActionError, NO_PERMISSION } from "./helpers";

export async function createOrderAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await authorize("orders:create");
  if (!user) return failure(NO_PERMISSION);

  let items: unknown;
  try {
    items = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    return failure("El pedido no es válido.");
  }
  const parsed = orderSchema.safeParse({ ...formToObject(formData), items });
  if (!parsed.success) return fromZodError(parsed.error);

  let orderId: string;
  try {
    orderId = (await createOrder(parsed.data, user.id)).id;
  } catch (error) {
    return handleActionError(error);
  }
  revalidatePath("/", "layout");
  redirect(`/pedidos/${orderId}?creado=1`);
}

const statusSchema = z.object({
  orderId: z.string().min(1),
  status: z.enum(OrderStatus),
});

export async function changeOrderStatusAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await authorize("orders:view");
  if (!user) return failure(NO_PERMISSION);

  const parsed = statusSchema.safeParse(formToObject(formData));
  if (!parsed.success) return failure("Solicitud no válida.");

  try {
    await changeOrderStatus(parsed.data.orderId, parsed.data.status, user);
  } catch (error) {
    return handleActionError(error);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
