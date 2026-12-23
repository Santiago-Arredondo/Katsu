/**
 * Ícono de la marca para favicon, accesos directos y la app instalada.
 * Se dibuja con ImageResponse (next/og), así que sólo usa estilos en línea.
 */
export function BrandIcon({ size, maskable = false }: { size: number; maskable?: boolean }) {
  // Los íconos "maskable" necesitan margen: el sistema puede recortarlos en círculo.
  const inner = maskable ? size * 0.62 : size;
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: maskable ? "#16191d" : "transparent",
      }}
    >
      <div
        style={{
          width: inner,
          height: inner,
          borderRadius: "50%",
          background: "#c8472a",
          color: "#ffffff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: inner * 0.58,
          fontWeight: 700,
          fontFamily: "sans-serif",
        }}
      >
        K
      </div>
    </div>
  );
}
