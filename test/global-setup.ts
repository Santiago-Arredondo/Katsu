import { execSync } from "node:child_process";
import { Client } from "pg";
import { testDatabaseUrl } from "./database-url.mjs";

/** Deja la base de pruebas vacía y con todas las migraciones aplicadas. */
export default async function setup() {
  const url = testDatabaseUrl();
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query("DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;");
  } finally {
    await client.end();
  }
  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "ignore",
  });
}
