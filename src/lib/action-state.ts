import { z } from "zod";

/** Resultado uniforme de las Server Actions usadas con useActionState. */
export type ActionState = {
  ok?: boolean;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** Valores a devolver al formulario (nunca contraseñas). */
  values?: Record<string, string>;
};

export const initialActionState: ActionState = {};

export function fromZodError(error: z.ZodError): ActionState {
  const { fieldErrors, formErrors } = z.flattenError(error);
  return {
    ok: false,
    message: formErrors[0] ?? "Revisa los campos marcados.",
    fieldErrors: fieldErrors as Record<string, string[] | undefined>,
  };
}

export function failure(message: string): ActionState {
  return { ok: false, message };
}

export function success(message: string): ActionState {
  return { ok: true, message };
}

/** Convierte FormData en objeto plano (los campos repetidos conservan el último valor). */
export function formToObject(formData: FormData): Record<string, string> {
  const obj: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") obj[key] = value;
  }
  return obj;
}
