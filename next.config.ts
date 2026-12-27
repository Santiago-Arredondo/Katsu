import type { NextConfig } from "next";

/**
 * En desarrollo, Next.js sólo sirve sus recursos a `localhost`. Para abrir la
 * app desde otro equipo de la red local (celular, tablet de cocina) se
 * permiten las IP privadas habituales; DEV_ALLOWED_ORIGINS agrega otras
 * (p. ej. un túnel), separadas por comas y sin protocolo ni puerto.
 */
const devOrigins = [
  "192.168.*.*",
  "10.*.*.*",
  "172.*.*.*",
  "*.local",
  ...(process.env.DEV_ALLOWED_ORIGINS?.split(",").map((o) => o.trim()).filter(Boolean) ?? []),
];

/**
 * Hosts adicionales desde los que se aceptan Server Actions, para proxies que
 * reenvían con su host interno (p. ej. GitHub Codespaces: "*.app.github.dev").
 * Separados por comas. Se leen al compilar (next build).
 */
const serverActionOrigins =
  process.env.SERVER_ACTIONS_ALLOWED_ORIGINS?.split(",").map((o) => o.trim()).filter(Boolean) ?? [];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: devOrigins,
  // Imagen autocontenida para desplegar en contenedores (Docker, Cloud Run, etc.).
  output: "standalone",
  experimental: {
    serverActions: { allowedOrigins: serverActionOrigins },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
