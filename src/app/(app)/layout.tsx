import Link from "next/link";
import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { Skeleton } from "@/components/ui/primitives";
import { BottomNav, MobileUserMenu, SidebarNav } from "@/components/shell/app-nav";

/**
 * Estructura de la app: barra lateral en escritorio, barra superior e
 * inferior en móvil. La navegación depende del usuario (rol), así que va
 * dentro de <Suspense>; el resto del marco se pre-renderiza.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh lg:pl-64">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2"
      >
        Saltar al contenido
      </a>

      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-8 bg-ink-900 p-4 lg:flex">
        <Link href="/" className="px-2 pt-2">
          <Brand inverted />
        </Link>
        <Suspense fallback={<NavSkeleton />}>
          <SidebarNav />
        </Suspense>
      </aside>

      <header className="sticky top-0 z-20 flex h-16 items-center justify-between bg-ink-900 px-4 lg:hidden">
        <Link href="/">
          <Brand inverted />
        </Link>
        <Suspense fallback={<div className="size-10" />}>
          <MobileUserMenu />
        </Suspense>
      </header>

      <main id="contenido" className="mx-auto max-w-7xl px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pt-10 lg:pb-12">
        {children}
      </main>

      <nav
        aria-label="Principal móvil"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-ink-900/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <Suspense fallback={<div className="h-14" />}>
          <BottomNav />
        </Suspense>
      </nav>
    </div>
  );
}

function NavSkeleton() {
  return (
    <div className="flex-1 space-y-2">
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-10 bg-white/10" />
      ))}
    </div>
  );
}
