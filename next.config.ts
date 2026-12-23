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

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: devOrigins,
  // Imagen autocontenida para desplegar en contenedores (Docker, Cloud Run, etc.).
  output: "standalone",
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
