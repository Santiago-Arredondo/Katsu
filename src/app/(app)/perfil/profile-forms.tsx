"use client";

import { useRef } from "react";
import { FormMessage, SubmitButton, TextField } from "@/components/ui/form";
import { Card } from "@/components/ui/primitives";
import { useFormAction } from "@/components/ui/use-form-action";
import { changePasswordAction, updateProfileAction } from "@/server/actions/users";

export function ProfileForm({ user }: { user: { name: string; phone: string | null } }) {
  const { state, pending, onSubmit } = useFormAction(updateProfileAction);
  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <Card className="space-y-4 p-5">
        <h2 className="font-semibold">Datos personales</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Nombre" name="name" defaultValue={user.name} autoComplete="name" error={state.fieldErrors?.name} />
          <TextField
            label="Teléfono"
            name="phone"
            type="tel"
            defaultValue={user.phone ?? ""}
            autoComplete="tel"
            error={state.fieldErrors?.phone}
          />
        </div>
        <FormMessage state={state} />
        <div className="flex justify-end">
          <SubmitButton pending={pending}>Guardar</SubmitButton>
        </div>
      </Card>
    </form>
  );
}

export function ChangePasswordForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const { state, pending, onSubmit } = useFormAction(async (prev, formData) => {
    const result = await changePasswordAction(prev, formData);
    if (result.ok) formRef.current?.reset();
    return result;
  });
  const errors = state.fieldErrors ?? {};
  return (
    <form ref={formRef} method="post" onSubmit={onSubmit} noValidate>
      <Card className="space-y-4 p-5">
        <h2 className="font-semibold">Cambiar contraseña</h2>
        <TextField
          label="Contraseña actual"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          error={errors.currentPassword}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Nueva contraseña"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            hint="Mínimo 8 caracteres, con letras y números."
            error={errors.newPassword}
          />
          <TextField
            label="Confirmar contraseña"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            error={errors.confirmPassword}
          />
        </div>
        <FormMessage state={state} />
        <div className="flex justify-end">
          <SubmitButton pending={pending}>Actualizar contraseña</SubmitButton>
        </div>
      </Card>
    </form>
  );
}
