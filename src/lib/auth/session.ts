import "server-only";
import { cookies, headers } from "next/headers";
import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "katsu_session";
const SESSION_HOURS = 12; // un turno largo

function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET debe existir y tener al menos 32 caracteres");
  }
  return new TextEncoder().encode(secret);
}

export type SessionPayload = { userId: string };

/**
 * Una cookie `secure` sólo viaja por HTTPS: si se marcara así al usar la app
 * por http:// en la red local, el navegador la descartaría y el login nunca
 * quedaría guardado. Se decide según el protocolo real de la petición (los
 * proxies de la nube envían `x-forwarded-proto: https`). COOKIE_SECURE=true
 * o false fuerza el valor.
 */
async function isSecureRequest(): Promise<boolean> {
  const forced = process.env.COOKIE_SECURE;
  if (forced === "true" || forced === "false") return forced === "true";
  const h = await headers();
  const proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (proto) return proto === "https";
  return h.get("origin")?.startsWith("https://") ?? false;
}

export async function createSession(userId: string): Promise<void> {
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);
  const token = await new SignJWT({ userId } satisfies SessionPayload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(secretKey());

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: await isSecureRequest(),
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function readSession(): Promise<SessionPayload | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    return typeof payload.userId === "string" ? { userId: payload.userId } : null;
  } catch {
    return null; // token vencido, alterado o firmado con otra clave
  }
}

export async function deleteSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
