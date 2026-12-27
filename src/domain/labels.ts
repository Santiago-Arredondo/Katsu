import type {
  MovementType,
  OrderStatus,
  OrderType,
  PaymentMethod,
  Role,
  TableStatus,
  Unit,
} from "./types";

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Administrador",
  CASHIER: "Caja",
  WAITER: "Mesero",
  KITCHEN: "Cocina",
};

export const UNIT_LABEL: Record<Unit, string> = {
  GRAM: "g",
  MILLILITER: "ml",
  UNIT: "und",
};

export const UNIT_NAME: Record<Unit, string> = {
  GRAM: "Gramos",
  MILLILITER: "Mililitros",
  UNIT: "Unidades",
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Pendiente",
  PREPARING: "En preparación",
  READY: "Listo",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};

/** Texto del botón que lleva el pedido a ese estado. */
export const ORDER_STATUS_ACTION: Record<OrderStatus, string> = {
  PENDING: "Pendiente",
  PREPARING: "Empezar a preparar",
  READY: "Marcar listo",
  DELIVERED: "Marcar entregado",
  CANCELLED: "Cancelar pedido",
};

export const ORDER_TYPE_LABEL: Record<OrderType, string> = {
  DINE_IN: "Mesa",
  TAKEAWAY: "Para llevar",
  DELIVERY: "Domicilio",
};

export const TABLE_STATUS_LABEL: Record<TableStatus, string> = {
  FREE: "Libre",
  OCCUPIED: "Ocupada",
  RESERVED: "Reservada",
};

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  CASH: "Efectivo",
  CARD: "Tarjeta",
  TRANSFER: "Transferencia",
};

export const MOVEMENT_LABEL: Record<MovementType, string> = {
  PURCHASE: "Compra",
  SALE: "Venta",
  SALE_REVERSAL: "Devolución por cancelación",
  ADJUSTMENT: "Ajuste de conteo",
  WASTE: "Merma",
};
