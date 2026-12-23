import "server-only";
import { db } from "@/lib/db";
import { toNumber } from "./decimal";
import { DomainError } from "./errors";

export function listCategories() {
  return db.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: { where: { active: true } } } } },
  });
}

export async function listProducts({ includeArchived = false } = {}) {
  const products = await db.product.findMany({
    where: includeArchived ? {} : { active: true },
    orderBy: [{ category: { sortOrder: "asc" } }, { name: "asc" }],
    include: {
      category: { select: { id: true, name: true } },
      recipe: {
        include: { ingredient: { select: { name: true, unit: true } } },
        orderBy: { quantity: "desc" },
      },
    },
  });
  return products.map(({ recipe, ...p }) => ({
    ...p,
    recipe: recipe.map((r) => ({
      name: r.ingredient.name,
      unit: r.ingredient.unit,
      quantity: toNumber(r.quantity),
    })),
  }));
}

/** Menú para el punto de venta: productos activos agrupados por categoría. */
export async function getMenu() {
  const categories = await db.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      products: {
        where: { active: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, price: true, available: true, description: true },
      },
    },
  });
  return categories.filter((c) => c.products.length > 0);
}

export async function getProduct(id: string) {
  const product = await db.product.findUnique({
    where: { id },
    include: { recipe: { include: { ingredient: true } } },
  });
  if (!product) return null;
  return {
    ...product,
    recipe: product.recipe.map((r) => ({
      ingredientId: r.ingredientId,
      quantity: toNumber(r.quantity),
      ingredient: {
        id: r.ingredient.id,
        name: r.ingredient.name,
        unit: r.ingredient.unit,
        unitCost: r.ingredient.unitCost,
        active: r.ingredient.active,
      },
    })),
  };
}

type ProductData = {
  name: string;
  description?: string;
  price: number;
  categoryId: string;
  available: boolean;
  recipe: { ingredientId: string; quantity: number }[];
};

async function assertRecipeIngredients(recipe: ProductData["recipe"]) {
  if (recipe.length === 0) return;
  const found = await db.ingredient.count({
    where: { id: { in: recipe.map((r) => r.ingredientId) }, active: true },
  });
  if (found !== recipe.length) throw new DomainError("La receta tiene insumos que no existen o están archivados.");
}

export async function createProduct({ recipe, ...data }: ProductData) {
  await assertRecipeIngredients(recipe);
  return db.product.create({
    data: { ...data, recipe: { create: recipe } },
  });
}

export async function updateProduct(id: string, { recipe, ...data }: ProductData) {
  await assertRecipeIngredients(recipe);
  return db.$transaction(async (tx) => {
    await tx.recipeItem.deleteMany({ where: { productId: id } });
    return tx.product.update({
      where: { id },
      data: { ...data, recipe: { create: recipe } },
    });
  });
}

export async function setProductAvailable(id: string, available: boolean) {
  await db.product.update({ where: { id }, data: { available } });
}

/** Borrado lógico: el producto se conserva por los pedidos históricos. */
export async function setProductActive(id: string, active: boolean) {
  await db.product.update({ where: { id }, data: { active } });
}

export function createCategory(data: { name: string; sortOrder: number }) {
  return db.category.create({ data });
}

export function updateCategory(id: string, data: { name: string; sortOrder: number }) {
  return db.category.update({ where: { id }, data });
}

export async function deleteCategory(id: string) {
  const products = await db.product.count({ where: { categoryId: id } });
  if (products > 0) {
    throw new DomainError(
      "La categoría tiene productos (incluidos los archivados). Muévelos a otra categoría primero.",
    );
  }
  await db.category.delete({ where: { id } });
}
