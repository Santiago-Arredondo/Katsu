import { ORDER_STATUS_LABEL, TABLE_STATUS_LABEL } from "@/domain/labels";
import type { OrderStatus, TableStatus } from "@/domain/types";
import { Badge } from "./ui/primitives";

const TONE = {
  PENDING: "amber",
  PREPARING: "blue",
  READY: "green",
  DELIVERED: "neutral",
  CANCELLED: "red",
} as const satisfies Record<OrderStatus, string>;

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={TONE[status]}>{ORDER_STATUS_LABEL[status]}</Badge>;
}

export const TABLE_TONE = {
  FREE: "green",
  OCCUPIED: "brand",
  RESERVED: "amber",
} as const satisfies Record<TableStatus, string>;

export function TableStatusBadge({ status }: { status: TableStatus }) {
  return <Badge tone={TABLE_TONE[status]}>{TABLE_STATUS_LABEL[status]}</Badge>;
}
