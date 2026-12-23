import "server-only";
import { failure, type ActionState } from "@/lib/action-state";
import { DomainError, isUniqueViolation } from "../errors";

export const NO_PERMISSION = "No tienes permiso para realizar esta acción.";

/** Traduce errores conocidos a mensajes para el usuario; registra los inesperados. */
export function handleActionError(
  error: unknown,
  messages: { unique?: string } = {},
): ActionState {
  if (error instanceof DomainError) return failure(error.message);
  if (isUniqueViolation(error)) return failure(messages.unique ?? "Ese registro ya existe.");
  console.error(error);
  return failure("Ocurrió un error inesperado. Intenta de nuevo.");
}
