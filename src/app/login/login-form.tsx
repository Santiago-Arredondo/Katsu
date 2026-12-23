"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, TextField } from "@/components/ui/form";
import { initialActionState } from "@/lib/action-state";
import { loginAction } from "@/server/actions/auth";

/**
 * Usa `action` nativo (mejora progresiva): el inicio de sesión funciona
 * aunque el JavaScript aún no haya cargado, p. ej. en una red lenta.
 */
export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initialActionState);
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <TextField
        label="Correo electrónico"
        name="email"
        type="email"
        autoComplete="username"
        required
        defaultValue={state.values?.email}
        key={state.values?.email}
        error={state.fieldErrors?.email}
      />
      <TextField
        label="Contraseña"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        error={state.fieldErrors?.password}
      />
      <SubmitButton pending={pending} className="w-full" size="lg" pendingText="Ingresando…">
        Ingresar
      </SubmitButton>
    </form>
  );
}
