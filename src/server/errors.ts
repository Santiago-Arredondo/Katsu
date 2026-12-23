import { Prisma } from "@/generated/prisma/client";

/**
 * Error de negocio esperado (stock insuficiente, transición inválida, etc.).
 * Su mensaje es seguro para mostrarlo al usuario.
 */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DomainError";
  }
}

export function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
  );
}
