"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/action-state";
import { cn } from "@/lib/cn";
import { Button } from "./button";

const controlClass =
  "block w-full rounded-lg border border-ink-900/15 bg-white px-3 py-2.5 text-ink-900 shadow-xs placeholder:text-ink-900/40 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20 disabled:bg-ink-900/5 aria-invalid:border-red-600";

type FieldProps = {
  label: string;
  name: string;
  error?: string[];
  hint?: ReactNode;
  className?: string;
};

/** Envuelve un control con su etiqueta, ayuda y error accesibles. */
function Field({
  label,
  error,
  hint,
  className,
  children,
}: Omit<FieldProps, "name"> & { children: (ids: { id: string; describedBy?: string }) => ReactNode }) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error?.length ? errorId : null, hint ? hintId : null]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-medium text-ink-800">
        {label}
      </label>
      {children({ id, describedBy: describedBy || undefined })}
      {hint && (
        <p id={hintId} className="text-xs text-ink-700/80">
          {hint}
        </p>
      )}
      {error?.length ? (
        <p id={errorId} className="text-sm text-red-700">
          {error[0]}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({
  label,
  name,
  error,
  hint,
  className,
  ...props
}: FieldProps & Omit<ComponentProps<"input">, "name">) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {({ id, describedBy }) => (
        <input
          id={id}
          name={name}
          aria-invalid={error?.length ? true : undefined}
          aria-describedby={describedBy}
          className={controlClass}
          {...props}
        />
      )}
    </Field>
  );
}

export function TextAreaField({
  label,
  name,
  error,
  hint,
  className,
  ...props
}: FieldProps & Omit<ComponentProps<"textarea">, "name">) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {({ id, describedBy }) => (
        <textarea
          id={id}
          name={name}
          rows={3}
          aria-invalid={error?.length ? true : undefined}
          aria-describedby={describedBy}
          className={controlClass}
          {...props}
        />
      )}
    </Field>
  );
}

export function SelectField({
  label,
  name,
  error,
  hint,
  className,
  options,
  placeholder,
  ...props
}: FieldProps &
  Omit<ComponentProps<"select">, "name"> & {
    options: { value: string; label: string }[];
    placeholder?: string;
  }) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {({ id, describedBy }) => (
        <select
          id={id}
          name={name}
          aria-invalid={error?.length ? true : undefined}
          aria-describedby={describedBy}
          className={controlClass}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

export function CheckboxField({
  label,
  name,
  description,
  ...props
}: { label: string; name: string; description?: string } & Omit<
  ComponentProps<"input">,
  "name" | "type"
>) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        name={name}
        type="checkbox"
        className="mt-0.5 size-5 rounded border-ink-900/30 accent-brand-600"
        {...props}
      />
      <label htmlFor={id} className="text-sm">
        <span className="font-medium text-ink-800">{label}</span>
        {description && <span className="block text-ink-700/80">{description}</span>}
      </label>
    </div>
  );
}

/**
 * Botón de envío. Recibe `pending` desde useFormAction; si no se pasa, usa
 * el estado del <form action> que lo contiene.
 */
export function SubmitButton({
  children,
  pending: pendingProp,
  pendingText = "Guardando…",
  ...props
}: ComponentProps<typeof Button> & { pending?: boolean; pendingText?: string }) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <Button type="submit" disabled={pending} {...props}>
      {pending ? pendingText : children}
    </Button>
  );
}

/** Mensaje general del formulario, anunciado a lectores de pantalla. */
export function FormMessage({ state }: { state: ActionState }) {
  if (!state.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={cn(
        "rounded-lg px-3 py-2 text-sm",
        state.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800",
      )}
    >
      {state.message}
    </p>
  );
}
