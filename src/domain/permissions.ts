import type { OrderStatus, Role } from "./types";

/**
 * Permisos de la aplicación. Cada rol tiene una lista explícita: así es fácil
 * auditar qué puede hacer cada perfil y agregar roles nuevos.
 */
export const PERMISSIONS = [
  "dashboard:view",
  "orders:view",
  "orders:create",
  "tables:view",
  "tables:operate",
  "tables:manage",
  "kitchen:view",
  "products:view",
  "products:manage",
  "inventory:view",
  "inventory:move",
  "inventory:manage",
  "users:manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  ADMIN: PERMISSIONS,
  CASHIER: [
    "dashboard:view",
    "orders:view",
    "orders:create",
    "tables:view",
    "tables:operate",
    "kitchen:view",
    "products:view",
    "inventory:view",
  ],
  WAITER: [
    "dashboard:view",
    "orders:view",
    "orders:create",
    "tables:view",
    "tables:operate",
    "products:view",
  ],
  KITCHEN: [
    "dashboard:view",
    "orders:view",
    "kitchen:view",
    "products:view",
    "inventory:view",
    "inventory:move",
  ],
};

export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

/**
 * Quién puede mover un pedido a cada estado. Cocina prepara; caja y meseros
 * entregan; sólo caja y administración cancelan (implica devolver stock).
 */
const STATUS_CHANGE_ROLES: Record<OrderStatus, readonly Role[]> = {
  PENDING: [],
  PREPARING: ["ADMIN", "KITCHEN"],
  READY: ["ADMIN", "KITCHEN"],
  DELIVERED: ["ADMIN", "CASHIER", "WAITER"],
  CANCELLED: ["ADMIN", "CASHIER"],
};

export function canSetOrderStatus(role: Role, target: OrderStatus): boolean {
  return STATUS_CHANGE_ROLES[target].includes(role);
}
