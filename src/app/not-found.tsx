import { LinkButton } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="text-sm font-semibold text-brand-700">404</p>
        <h1 className="mt-2 text-2xl font-semibold">No encontramos esta página</h1>
        <p className="mt-2 text-sm text-ink-700/80">Puede que el registro haya sido eliminado o que el enlace esté mal.</p>
        <LinkButton href="/" className="mt-6">
          Volver al inicio
        </LinkButton>
      </div>
    </main>
  );
}
