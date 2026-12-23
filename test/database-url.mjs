import "dotenv/config";

/**
 * URL de la base de datos de pruebas. Se borra por completo en cada
 * ejecución, así que se exige que su nombre termine en "_test" para no
 * apuntar por error a la base de desarrollo o de producción.
 * @returns {string}
 */
export function testDatabaseUrl() {
  const url = process.env.TEST_DATABASE_URL ?? "postgresql://katsu:katsu@localhost:5433/katsu_test";
  const name = new URL(url).pathname.replace(/^\//, "");
  if (!name.endsWith("_test")) {
    throw new Error(
      `TEST_DATABASE_URL debe apuntar a una base cuyo nombre termine en "_test" (recibido: "${name}").`,
    );
  }
  return url;
}
