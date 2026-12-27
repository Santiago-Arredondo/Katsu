import { z } from "zod";
import { MANUAL_MOVEMENT_TYPES } from "@/domain/inventory";
import { parseDecimal } from "@/domain/units";
import {
  OrderType,
  PaymentMethod,
  Role,
  TableStatus,
  Unit,
} from "@/domain/types";

const trimmed = (max: number) => z.string().trim().max(max);
const requiredText = (label: string, max = 120) =>
  trimmed(max).min(1, `${label} es obligatorio`);
/** Campo de texto opcional: "" se convierte en undefined. */
const optionalText = (max: number) =>
  trimmed(max)
    .optional()
    .transform((v) => (v ? v : undefined));

const intFromForm = (label: string, { min = 0, max = 100_000_000 } = {}) =>
  z.coerce
    .number({ error: `${label} debe ser un número` })
    .int(`${label} debe ser un número entero`)
    .min(min, `${label} debe ser al menos ${min}`)
    .max(max, `${label} es demasiado grande`);

// Un checkbox sin marcar no se envía en el FormData: ausente = false.
const hasAtMost3Decimals = (n: number) => Math.abs(Math.round(n * 1000) - n * 1000) < 1e-6;

/** Número decimal desde un formulario, con hasta 3 decimales. */
const decimalFromForm = (label: string, { min = 0, max = 100_000_000, positive = false } = {}) =>
  z
    .union([z.string(), z.number()])
    .transform((v) => (typeof v === "number" ? v : parseDecimal(v)))
    .pipe(
      z
        .number({ error: `${label} debe ser un número` })
        .refine(Number.isFinite, `${label} debe ser un número`)
        .refine((n) => !positive || n > 0, `${label} debe ser mayor a 0`)
        .refine((n) => n >= min, `${label} no puede ser menor a ${min}`)
        .refine((n) => n <= max, `${label} es demasiado grande`)
        .refine(hasAtMost3Decimals, `${label} admite máximo 3 decimales`),
    );

const checkbox = z
  .enum(["on", "true", "false"])
  .optional()
  .transform((v) => v === "on" || v === "true");

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Correo electrónico no válido"));

export const passwordSchema = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres")
  .max(72, "La contraseña es demasiado larga")
  .regex(/[A-Za-z]/, "La contraseña debe incluir letras")
  .regex(/\d/, "La contraseña debe incluir números");

// ---------- Autenticación y usuarios ----------

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Ingresa tu contraseña"),
});

const phone = optionalText(20).refine(
  (v) => v === undefined || /^[+\d\s()-]{7,20}$/.test(v),
  "Teléfono no válido",
);

export const userCreateSchema = z.object({
  name: requiredText("El nombre"),
  email,
  phone,
  role: z.enum(Role, "Rol no válido"),
  password: passwordSchema,
});

export const userUpdateSchema = z.object({
  name: requiredText("El nombre"),
  email,
  phone,
  role: z.enum(Role, "Rol no válido"),
  active: checkbox,
});

export const profileSchema = z.object({
  name: requiredText("El nombre"),
  phone,
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Ingresa tu contraseña actual"),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Las contraseñas no coinciden",
  });

export const resetPasswordSchema = z.object({ password: passwordSchema });

// ---------- Productos ----------

export const categorySchema = z.object({
  name: requiredText("El nombre", 60),
  sortOrder: intFromForm("El orden", { max: 999 }).default(0),
});

const recipeItemSchema = z.object({
  ingredientId: z.string().min(1, "Selecciona el insumo"),
  quantity: decimalFromForm("La cantidad del insumo", { positive: true, max: 1_000_000 }),
});

export const productSchema = z.object({
  name: requiredText("El nombre", 80),
  description: optionalText(300),
  price: intFromForm("El precio", { min: 0, max: 10_000_000 }),
  categoryId: z.string().min(1, "Selecciona una categoría"),
  available: checkbox,
  recipe: z
    .string()
    .default("[]")
    .transform((raw, ctx) => {
      try {
        return JSON.parse(raw) as unknown;
      } catch {
        ctx.addIssue({ code: "custom", message: "Receta no válida" });
        return z.NEVER;
      }
    })
    .pipe(
      z
        .array(recipeItemSchema)
        .max(30)
        .refine(
          (items) => new Set(items.map((i) => i.ingredientId)).size === items.length,
          "Hay insumos repetidos en la receta",
        ),
    ),
});

// ---------- Inventario ----------

/**
 * Insumo. El stock mínimo y el costo se escriben en la unidad principal
 * (kg, L o und); la presentación de compra, en la unidad base (g, ml o und).
 */
export const ingredientSchema = z
  .object({
    name: requiredText("El nombre", 80),
    unit: z.enum(Unit, "Unidad no válida"),
    minStock: decimalFromForm("El stock mínimo"),
    unitCost: decimalFromForm("El costo", { max: 100_000_000 }),
    presentationName: optionalText(40),
    presentationSize: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() ? parseDecimal(v) : undefined))
      .pipe(
        z
          .number({ error: "El contenido debe ser un número" })
          .positive("El contenido debe ser mayor a 0")
          .max(100_000_000)
          .refine(hasAtMost3Decimals, "Máximo 3 decimales")
          .optional(),
      ),
  })
  .superRefine((d, ctx) => {
    if (d.presentationName && d.presentationSize === undefined) {
      ctx.addIssue({ code: "custom", path: ["presentationSize"], message: "Indica cuánto trae la presentación" });
    }
    if (!d.presentationName && d.presentationSize !== undefined) {
      ctx.addIssue({ code: "custom", path: ["presentationName"], message: "Ponle un nombre a la presentación" });
    }
  });

export type IngredientInput = z.infer<typeof ingredientSchema>;

/** Movimiento manual: la cantidad y el costo vienen en la unidad elegida (inputUnit). */
export const movementSchema = z.object({
  type: z.enum(MANUAL_MOVEMENT_TYPES, "Tipo de movimiento no válido"),
  quantity: decimalFromForm("La cantidad"),
  inputUnit: z.string().min(1, "Selecciona la unidad"),
  unitCost: decimalFromForm("El costo", { max: 100_000_000 }).optional(),
  note: optionalText(200),
});

export type MovementInput = z.infer<typeof movementSchema>;

// ---------- Pedidos ----------

const orderItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(99),
  notes: z.string().trim().max(120).optional(),
});

export const orderSchema = z
  .object({
    type: z.enum(OrderType, "Selecciona el tipo de pedido"),
    paymentMethod: z.enum(PaymentMethod, "Selecciona el medio de pago"),
    tableId: optionalText(40),
    customerName: optionalText(80),
    customerPhone: phone,
    address: optionalText(200),
    notes: optionalText(300),
    deliveryFee: intFromForm("El valor del domicilio", { max: 1_000_000 }).default(0),
    items: z
      .array(orderItemSchema)
      .min(1, "Agrega al menos un producto")
      .max(50, "El pedido tiene demasiados productos"),
  })
  .superRefine((o, ctx) => {
    if (o.type === "DINE_IN" && !o.tableId) {
      ctx.addIssue({ code: "custom", path: ["tableId"], message: "Selecciona la mesa" });
    }
    if (o.type === "DELIVERY") {
      if (!o.customerName)
        ctx.addIssue({ code: "custom", path: ["customerName"], message: "Indica el cliente" });
      if (!o.customerPhone)
        ctx.addIssue({ code: "custom", path: ["customerPhone"], message: "Indica el teléfono" });
      if (!o.address)
        ctx.addIssue({ code: "custom", path: ["address"], message: "Indica la dirección" });
    }
  })
  .transform((o) => ({
    ...o,
    // La mesa sólo aplica a pedidos en mesa y el domicilio sólo a domicilios.
    tableId: o.type === "DINE_IN" ? o.tableId : undefined,
    deliveryFee: o.type === "DELIVERY" ? o.deliveryFee : 0,
  }));

export type OrderInput = z.infer<typeof orderSchema>;

// ---------- Mesas ----------

export const tableSchema = z.object({
  number: intFromForm("El número de mesa", { min: 1, max: 999 }),
  seats: intFromForm("El número de puestos", { min: 1, max: 40 }),
  zone: optionalText(40),
});

export type TableInput = z.infer<typeof tableSchema>;

/** Cambio de estado de una mesa. `from` es el estado que vio el usuario (bloqueo optimista). */
export const tableStatusSchema = z.object({
  tableId: z.string().min(1),
  from: z.enum(TableStatus),
  to: z.enum(TableStatus),
  reservationNote: optionalText(80),
});
