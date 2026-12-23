import type { MetadataRoute } from "next";

/**
 * Manifiesto de la aplicación web: permite instalar Katsu como app de
 * escritorio o del celular desde Chrome/Edge ("Instalar Katsu"), con
 * ventana propia e ícono en el menú de inicio y la barra de tareas.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Katsu · Gestión",
    short_name: "Katsu",
    description: "Pedidos, cocina, menú, inventario y equipo de Katsu Sushi & Poke.",
    lang: "es-CO",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#faf7f2",
    theme_color: "#16191d",
    categories: ["business", "food", "productivity"],
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Nuevo pedido", url: "/pedidos/nuevo" },
      { name: "Cocina", url: "/cocina" },
      { name: "Inventario", url: "/inventario" },
    ],
  };
}
