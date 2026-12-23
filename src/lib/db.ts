import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Falta la variable de entorno DATABASE_URL");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

// Un solo cliente (y pool de conexiones) por proceso, también entre recargas en desarrollo.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function client(): PrismaClient {
  return (globalForPrisma.prisma ??= createClient());
}

/**
 * Cliente de Prisma creado en el primer uso, no al importar el módulo: así
 * `next build` funciona sin DATABASE_URL (en Docker y en la nube los secretos
 * suelen existir sólo en tiempo de ejecución).
 */
export const db = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const instance = client();
    const value = Reflect.get(instance, property, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
