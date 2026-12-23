import { NextResponse, type NextRequest } from "next/server";

/**
 * Chequeo optimista: si no hay cookie de sesión, se redirige al login sin
 * renderizar nada. La verificación real (firma, usuario activo, permisos)
 * ocurre en el Data Access Layer de cada página y Server Action.
 */
const SESSION_COOKIE = "katsu_session";

export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has(SESSION_COOKIE);
  const isLogin = request.nextUrl.pathname === "/login";

  if (!hasSession && !isLogin) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Todo excepto recursos estáticos, internos de Next, el manifiesto y los
  // íconos (el navegador los pide sin sesión para instalar la app).
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icon|apple-icon|icons/|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)",
  ],
};
