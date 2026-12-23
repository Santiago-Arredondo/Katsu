import { cn } from "@/lib/cn";

/** Logotipo textual de Katsu. */
export function Brand({ className, inverted }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        aria-hidden="true"
        className="grid size-9 place-items-center rounded-full bg-brand-600 text-lg font-bold text-white"
      >
        か
      </span>
      <span className="leading-tight">
        <span
          className={cn(
            "block text-lg font-bold tracking-[0.2em]",
            inverted ? "text-white" : "text-ink-950",
          )}
        >
          KATSU
        </span>
        <span
          className={cn(
            "block text-[0.65rem] tracking-[0.18em] uppercase",
            inverted ? "text-white/60" : "text-ink-700/70",
          )}
        >
          Sushi & Poke
        </span>
      </span>
    </span>
  );
}
