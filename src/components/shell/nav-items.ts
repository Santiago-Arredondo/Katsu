import type { Permission } from "@/domain/permissions";

export type NavKey = "home" | "orders" | "tables" | "kitchen" | "products" | "inventory" | "users";

export type NavItem = {
  key: NavKey;
  href: string;
  label: string;
  permission: Permission;
};

export const NAV_ITEMS: readonly NavItem[] = [
  { key: "home", href: "/", label: "Inicio", permission: "dashboard:view" },
  { key: "orders", href: "/pedidos", label: "Pedidos", permission: "orders:view" },
  { key: "tables", href: "/mesas", label: "Mesas", permission: "tables:view" },
  { key: "kitchen", href: "/cocina", label: "Cocina", permission: "kitchen:view" },
  { key: "products", href: "/productos", label: "Menú", permission: "products:view" },
  { key: "inventory", href: "/inventario", label: "Inventario", permission: "inventory:view" },
  { key: "users", href: "/usuarios", label: "Equipo", permission: "users:manage" },
];
