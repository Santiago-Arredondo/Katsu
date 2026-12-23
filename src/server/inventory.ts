import "server-only";
import { db } from "@/lib/db";
import { movementDelta } from "@/domain/inventory";
import { costToBase, findInputUnit, MAIN_UNIT, round3, toBase } from "@/domain/units";
import type { IngredientInput, MovementInput } from "@/lib/validation";
import { DomainError } from "./errors";
import { toNumber } from "./decimal";

/*
 * Postgres guarda las cantidades como numeric (Prisma.Decimal). Esta capa las
 * convierte a number al leer, de modo que la interfaz y el dominio trabajen
 * con números simples; las operaciones de stock se hacen en la base de datos.
 */

type IngredientRow = Awaited<ReturnType<typeof db.ingredient.findFirstOrThrow>>;

function toIngredient(row: IngredientRow) {
  return {
    id: row.id,
    name: row.name,
    unit: row.unit,
    stock: toNumber(row.stock),
    minStock: toNumber(row.minStock),
    unitCost: row.unitCost,
    active: row.active,
    presentation:
      row.presentationName && row.presentationSize
        ? { name: row.presentationName, size: toNumber(row.presentationSize) }
        : null,
  };
}

export type Ingredient = ReturnType<typeof toIngredient>;

export async function listIngredients({ includeArchived = false } = {}): Promise<Ingredient[]> {
  const rows = await db.ingredient.findMany({
    where: includeArchived ? {} : { active: true },
    orderBy: { name: "asc" },
  });
  return rows.map(toIngredient);
}

export async function getIngredient(id: string) {
  const row = await db.ingredient.findUnique({
    where: { id },
    include: {
      movements: {
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { user: { select: { name: true } } },
      },
      recipeItems: {
        where: { product: { active: true } },
        include: { product: { select: { id: true, name: true } } },
      },
    },
  });
  if (!row) return null;
  return {
    ...toIngredient(row),
    movements: row.movements.map((m) => ({
      id: m.id,
      type: m.type,
      quantity: toNumber(m.quantity),
      stockAfter: toNumber(m.stockAfter),
      note: m.note,
      createdAt: m.createdAt,
      userName: m.user.name,
    })),
    usedIn: row.recipeItems.map((r) => ({
      productId: r.product.id,
      productName: r.product.name,
      quantity: toNumber(r.quantity),
    })),
  };
}

/** Convierte lo que se escribe en el formulario (kg, $/kg…) a la unidad base. */
function ingredientData(input: IngredientInput) {
  const main = MAIN_UNIT[input.unit];
  return {
    name: input.name,
    unit: input.unit,
    minStock: toBase(input.minStock, main.factor),
    unitCost: costToBase(input.unitCost, main.factor),
    presentationName: input.presentationName ?? null,
    presentationSize: input.presentationSize ?? null,
  };
}

export function createIngredient(input: IngredientInput) {
  return db.ingredient.create({ data: ingredientData(input) });
}

export async function updateIngredient(id: string, input: IngredientInput) {
  const current = await db.ingredient.findUnique({
    where: { id },
    include: { _count: { select: { movements: true } } },
  });
  if (!current) throw new DomainError("El insumo no existe.");
  // Cambiar la unidad con historial existente dejaría cantidades sin sentido.
  if (current.unit !== input.unit && current._count.movements > 0) {
    throw new DomainError("No se puede cambiar la unidad de un insumo con movimientos.");
  }
  return db.ingredient.update({ where: { id }, data: ingredientData(input) });
}

export async function setIngredientActive(id: string, active: boolean) {
  if (!active) {
    const usedBy = await db.recipeItem.findMany({
      where: { ingredientId: id, product: { active: true } },
      include: { product: { select: { name: true } } },
    });
    if (usedBy.length > 0) {
      throw new DomainError(
        `Se usa en: ${usedBy.map((r) => r.product.name).join(", ")}. Quítalo de esas recetas primero.`,
      );
    }
  }
  await db.ingredient.update({ where: { id }, data: { active } });
}

export async function registerMovement(
  ingredientId: string,
  input: Omit<MovementInput, "note"> & { note?: string },
  userId: string,
) {
  return db.$transaction(async (tx) => {
    const row = await tx.ingredient.findUnique({ where: { id: ingredientId } });
    if (!row || !row.active) throw new DomainError("El insumo no existe.");
    const ingredient = toIngredient(row);

    // La unidad se resuelve en el servidor: nunca se confía en un factor enviado por el cliente.
    const inputUnit = findInputUnit(ingredient.unit, input.inputUnit, ingredient.presentation);
    if (!inputUnit) throw new DomainError("Esa unidad no aplica para este insumo.");

    const quantity = toBase(input.quantity, inputUnit.factor);
    if (input.type !== "ADJUSTMENT" && quantity <= 0) {
      throw new DomainError("La cantidad debe ser mayor a 0.");
    }
    const delta = round3(movementDelta(input.type, quantity, ingredient.stock));
    if (delta === 0) {
      throw new DomainError("El conteo coincide con el stock actual; no hay nada que ajustar.");
    }
    const newStock = round3(ingredient.stock + delta);
    if (newStock < 0) {
      throw new DomainError("No hay suficiente stock para registrar esa salida.");
    }

    // En compras, el costo se actualiza con promedio ponderado.
    let unitCost = ingredient.unitCost;
    if (input.type === "PURCHASE" && input.unitCost !== undefined) {
      const purchaseCost = costToBase(input.unitCost, inputUnit.factor);
      const previous = Math.max(ingredient.stock, 0);
      unitCost = (previous * ingredient.unitCost + quantity * purchaseCost) / (previous + quantity);
    }

    // Bloqueo optimista: si otro movimiento o una venta cambió el stock desde
    // que se leyó, no se sobrescribe y se pide reintentar.
    const updated = await tx.ingredient.updateMany({
      where: { id: ingredientId, stock: row.stock },
      data: { stock: newStock, unitCost },
    });
    if (updated.count === 0) {
      throw new DomainError("El stock cambió mientras registrabas el movimiento. Intenta de nuevo.");
    }
    await tx.inventoryMovement.create({
      data: {
        ingredientId,
        type: input.type,
        quantity: delta,
        stockAfter: newStock,
        note: input.note,
        userId,
      },
    });
  });
}
