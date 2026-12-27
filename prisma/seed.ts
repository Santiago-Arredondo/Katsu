/**
 * Datos de ejemplo para desarrollo: usuarios por rol, menú base de sushi y
 * poke, insumos con recetas. Ejecutar con `npm run db:seed`.
 * Es idempotente para usuarios, categorías, insumos, productos y mesas (upsert por nombre/correo/número).
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Role, type Unit } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("Falta la variable de entorno DATABASE_URL");
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

// SEED_PASSWORD permite otra contraseña (p. ej. aleatoria en Codespaces).
const DEV_PASSWORD = process.env.SEED_PASSWORD || "Katsu2026";
if (DEV_PASSWORD.length < 8) throw new Error("SEED_PASSWORD debe tener al menos 8 caracteres");

const USERS: { name: string; email: string; role: Role }[] = [
  { name: "Administrador Katsu", email: "admin@katsu.co", role: "ADMIN" },
  { name: "Laura Caja", email: "caja@katsu.co", role: "CASHIER" },
  { name: "Andrés Mesero", email: "mesero@katsu.co", role: "WAITER" },
  { name: "Kenji Cocina", email: "cocina@katsu.co", role: "KITCHEN" },
];

// [nombre, unidad, stock, mínimo, costo COP por unidad base, presentación de compra]
type Presentation = { name: string; size: number };
const INGREDIENTS: [string, Unit, number, number, number, Presentation?][] = [
  ["Arroz de sushi", "GRAM", 20000, 5000, 8, { name: "Bulto 25 kg", size: 25000 }],
  ["Salmón fresco", "GRAM", 6000, 2000, 75],
  ["Atún", "GRAM", 3000, 1000, 68],
  ["Langostino", "GRAM", 2500, 800, 55],
  ["Pollo", "GRAM", 4000, 1000, 22],
  ["Queso crema", "GRAM", 3000, 800, 30],
  ["Aguacate", "GRAM", 3000, 1000, 14],
  ["Pepino", "GRAM", 2000, 500, 5],
  ["Mango", "GRAM", 2000, 500, 8],
  ["Edamame", "GRAM", 3000, 800, 18],
  ["Alga nori", "UNIT", 150, 40, 450, { name: "Paquete x 50", size: 50 }],
  ["Salsa teriyaki", "MILLILITER", 3000, 800, 12],
  ["Salsa de soya", "MILLILITER", 5000, 1000, 6, { name: "Garrafa 5 L", size: 5000 }],
  ["Mayonesa spicy", "MILLILITER", 2000, 500, 14],
  ["Ajonjolí", "GRAM", 1000, 200, 20],
  ["Panko", "GRAM", 2000, 500, 12],
  ["Gyozas congeladas", "UNIT", 120, 30, 900],
  ["Gaseosa 400 ml", "UNIT", 48, 12, 2200, { name: "Paca x 12", size: 12 }],
  ["Té verde frío", "UNIT", 24, 6, 3500],
];

type Recipe = [ingredient: string, quantity: number][];

const MENU: {
  category: string;
  sortOrder: number;
  products: { name: string; price: number; description: string; recipe: Recipe }[];
}[] = [
  {
    category: "Rolls",
    sortOrder: 1,
    products: [
      {
        name: "Katsu Roll",
        price: 34000,
        description: "Langostino apanado, queso crema y aguacate, cubierto de salmón flameado.",
        recipe: [["Arroz de sushi", 150], ["Alga nori", 1], ["Langostino", 60], ["Panko", 15], ["Queso crema", 30], ["Aguacate", 30], ["Salmón fresco", 40]],
      },
      {
        name: "Philadelphia Roll",
        price: 29000,
        description: "Salmón, queso crema y pepino.",
        recipe: [["Arroz de sushi", 150], ["Alga nori", 1], ["Salmón fresco", 60], ["Queso crema", 40], ["Pepino", 20]],
      },
      {
        name: "Spicy Tuna Roll",
        price: 31000,
        description: "Atún picante, pepino y ajonjolí tostado.",
        recipe: [["Arroz de sushi", 150], ["Alga nori", 1], ["Atún", 70], ["Mayonesa spicy", 20], ["Pepino", 20], ["Ajonjolí", 5]],
      },
      {
        name: "Temaki de salmón",
        price: 18000,
        description: "Cono de nori con arroz, salmón, aguacate y queso crema.",
        recipe: [["Arroz de sushi", 80], ["Alga nori", 0.5], ["Salmón fresco", 50], ["Aguacate", 20], ["Queso crema", 15]],
      },
      {
        name: "Mango Roll",
        price: 28000,
        description: "Langostino, aguacate y láminas de mango.",
        recipe: [["Arroz de sushi", 150], ["Alga nori", 1], ["Langostino", 50], ["Aguacate", 30], ["Mango", 40]],
      },
    ],
  },
  {
    category: "Poke bowls",
    sortOrder: 2,
    products: [
      {
        name: "Poke de salmón",
        price: 36000,
        description: "Arroz de sushi, salmón, aguacate, edamame, mango y salsa de soya.",
        recipe: [["Arroz de sushi", 200], ["Salmón fresco", 120], ["Aguacate", 50], ["Edamame", 40], ["Mango", 40], ["Salsa de soya", 20]],
      },
      {
        name: "Poke de atún spicy",
        price: 37000,
        description: "Atún en mayonesa spicy, pepino, aguacate y ajonjolí.",
        recipe: [["Arroz de sushi", 200], ["Atún", 120], ["Mayonesa spicy", 25], ["Pepino", 40], ["Aguacate", 50], ["Ajonjolí", 5]],
      },
      {
        name: "Poke teriyaki",
        price: 32000,
        description: "Pollo teriyaki, edamame, pepino y mango.",
        recipe: [["Arroz de sushi", 200], ["Pollo", 140], ["Salsa teriyaki", 30], ["Edamame", 40], ["Pepino", 40], ["Mango", 40]],
      },
    ],
  },
  {
    category: "Entradas",
    sortOrder: 3,
    products: [
      {
        name: "Gyozas (5 und)",
        price: 18000,
        description: "Gyozas de cerdo a la plancha con salsa de soya.",
        recipe: [["Gyozas congeladas", 5], ["Salsa de soya", 20]],
      },
      {
        name: "Edamame",
        price: 14000,
        description: "Edamame al vapor con sal marina.",
        recipe: [["Edamame", 150]],
      },
    ],
  },
  {
    category: "Bebidas",
    sortOrder: 4,
    products: [
      { name: "Gaseosa", price: 5000, description: "400 ml.", recipe: [["Gaseosa 400 ml", 1]] },
      { name: "Té verde frío", price: 7000, description: "Botella personal.", recipe: [["Té verde frío", 1]] },
    ],
  },
];

// Mesas: [número, puestos, zona]
const TABLES: [number, number, string][] = [
  [1, 2, "Salón"],
  [2, 2, "Salón"],
  [3, 4, "Salón"],
  [4, 4, "Salón"],
  [5, 4, "Salón"],
  [6, 6, "Salón"],
  [7, 2, "Barra"],
  [8, 2, "Barra"],
  [9, 4, "Terraza"],
  [10, 4, "Terraza"],
];

async function main() {
  const passwordHash = await bcrypt.hash(DEV_PASSWORD, 12);
  for (const u of USERS) {
    await db.user.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, passwordHash },
    });
  }
  const admin = await db.user.findUniqueOrThrow({ where: { email: "admin@katsu.co" } });

  const ingredientIds = new Map<string, string>();
  for (const [name, unit, stock, minStock, unitCost, presentation] of INGREDIENTS) {
    const presentationData = {
      presentationName: presentation?.name ?? null,
      presentationSize: presentation?.size ?? null,
    };
    const existing = await db.ingredient.findUnique({ where: { name } });
    if (existing && presentation && !existing.presentationName) {
      await db.ingredient.update({ where: { id: existing.id }, data: presentationData });
    }
    const ingredient =
      existing ??
      (await db.ingredient.create({
        data: {
          name,
          unit,
          stock,
          minStock,
          unitCost,
          ...presentationData,
          movements: {
            create: { type: "ADJUSTMENT", quantity: stock, stockAfter: stock, note: "Inventario inicial", userId: admin.id },
          },
        },
      }));
    ingredientIds.set(name, ingredient.id);
  }

  for (const group of MENU) {
    const category = await db.category.upsert({
      where: { name: group.category },
      update: {},
      create: { name: group.category, sortOrder: group.sortOrder },
    });
    for (const p of group.products) {
      if (await db.product.findUnique({ where: { name: p.name } })) continue;
      await db.product.create({
        data: {
          name: p.name,
          price: p.price,
          description: p.description,
          categoryId: category.id,
          recipe: {
            create: p.recipe.map(([ingredient, quantity]) => {
              const ingredientId = ingredientIds.get(ingredient);
              if (!ingredientId) throw new Error(`Insumo desconocido en receta: ${ingredient}`);
              return { ingredientId, quantity };
            }),
          },
        },
      });
    }
  }

  for (const [number, seats, zone] of TABLES) {
    await db.diningTable.upsert({ where: { number }, update: {}, create: { number, seats, zone } });
  }

  console.log("Datos de ejemplo cargados.");
  console.log(`Usuarios: ${USERS.map((u) => u.email).join(", ")} — contraseña: ${DEV_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
