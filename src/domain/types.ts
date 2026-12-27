/**
 * Tipos del dominio. Se re-exportan desde el cliente generado de Prisma para
 * que exista una sola fuente de verdad, pero importando sólo los enums
 * (sin dependencias de servidor), de modo que sirvan también en el cliente.
 */
export {
  MovementType,
  OrderStatus,
  OrderType,
  PaymentMethod,
  Role,
  TableStatus,
  Unit,
} from "@/generated/prisma/enums";
