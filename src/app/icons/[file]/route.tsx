import { ImageResponse } from "next/og";
import { BrandIcon } from "../../brand-icon";

/** Íconos PNG del manifiesto (requeridos para instalar la app). */
const ICONS = {
  "192.png": { size: 192, maskable: false },
  "512.png": { size: 512, maskable: false },
  "maskable-512.png": { size: 512, maskable: true },
} as const;

type IconFile = keyof typeof ICONS;

export function generateStaticParams() {
  return Object.keys(ICONS).map((file) => ({ file }));
}

export async function GET(_request: Request, { params }: RouteContext<"/icons/[file]">) {
  const { file } = await params;
  if (!(file in ICONS)) return new Response("Not found", { status: 404 });
  const { size, maskable } = ICONS[file as IconFile];
  return new ImageResponse(<BrandIcon size={size} maskable={maskable} />, {
    width: size,
    height: size,
  });
}
