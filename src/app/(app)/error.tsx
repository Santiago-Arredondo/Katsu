"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-xl font-semibold">Algo salió mal</h1>
      <p className="mt-2 text-sm text-ink-700/80">
        No pudimos cargar esta sección. Intenta de nuevo; si el problema sigue, avisa al administrador.
      </p>
      {error.digest && <p className="mt-2 font-mono text-xs text-ink-700/60">Ref: {error.digest}</p>}
      <Button className="mt-6" onClick={reset}>
        Reintentar
      </Button>
    </div>
  );
}
