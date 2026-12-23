"use client";

import { useOptimistic, useTransition } from "react";
import { cn } from "@/lib/cn";
import { toggleProductAvailableAction } from "@/server/actions/products";

/** Interruptor de disponibilidad con actualización optimista. */
export function AvailabilityToggle({
  productId,
  available,
  name,
}: {
  productId: string;
  available: boolean;
  name: string;
}) {
  const [optimistic, setOptimistic] = useOptimistic(available);
  const [, startTransition] = useTransition();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={optimistic}
      aria-label={`${name} disponible`}
      onClick={() =>
        startTransition(async () => {
          setOptimistic(!optimistic);
          const result = await toggleProductAvailableAction(productId, !optimistic);
          if (result.ok === false && result.message) alert(result.message);
        })
      }
      className="flex min-h-11 items-center gap-2 text-sm"
    >
      <span
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors",
          optimistic ? "bg-emerald-600" : "bg-ink-900/20",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform",
            optimistic ? "translate-x-5.5" : "translate-x-0.5",
          )}
        />
      </span>
      <span className="w-20 text-left">{optimistic ? "Disponible" : "Agotado"}</span>
    </button>
  );
}
