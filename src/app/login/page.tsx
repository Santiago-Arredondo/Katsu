import type { Metadata } from "next";
import { Brand } from "@/components/brand";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-ink-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Brand inverted />
        <div>
          <p className="text-4xl leading-tight font-semibold">
            Pedidos, cocina e inventario
            <br />
            <span className="text-brand-500">en un solo lugar.</span>
          </p>
          <p className="mt-4 max-w-md text-white/70">
            Panel interno para el equipo de Katsu Sushi & Poke.
          </p>
        </div>
        <div
          aria-hidden="true"
          className="absolute -right-24 -bottom-24 size-96 rounded-full border-[40px] border-brand-600/30"
        />
      </section>

      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Brand className="mb-10 lg:hidden" />
          <h1 className="text-2xl font-semibold text-ink-950">Iniciar sesión</h1>
          <p className="mt-1 mb-8 text-sm text-ink-700/80">Ingresa con tu cuenta del equipo.</p>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
