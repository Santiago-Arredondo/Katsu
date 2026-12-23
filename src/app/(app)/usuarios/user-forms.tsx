"use client";

import { useRef } from "react";
import { LinkButton } from "@/components/ui/button";
import {
  CheckboxField,
  FormMessage,
  SelectField,
  SubmitButton,
  TextField,
} from "@/components/ui/form";
import { Card } from "@/components/ui/primitives";
import { useFormAction } from "@/components/ui/use-form-action";
import { ROLE_LABEL } from "@/domain/labels";
import { Role } from "@/domain/types";
import type { ActionState } from "@/lib/action-state";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

const ROLE_OPTIONS = Object.values(Role).map((r) => ({ value: r, label: ROLE_LABEL[r] }));
const PASSWORD_HINT = "Mínimo 8 caracteres, con letras y números.";

export function CreateUserForm({ action }: { action: Action }) {
  const { state, pending, onSubmit } = useFormAction(action);
  const errors = state.fieldErrors ?? {};
  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <Card className="space-y-4 p-5">
        <TextField label="Nombre completo" name="name" autoComplete="off" error={errors.name} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Correo electrónico" name="email" type="email" autoComplete="off" error={errors.email} />
          <TextField label="Teléfono" name="phone" type="tel" error={errors.phone} />
        </div>
        <SelectField label="Rol" name="role" defaultValue="WAITER" options={ROLE_OPTIONS} error={errors.role} />
        <TextField
          label="Contraseña inicial"
          name="password"
          type="password"
          autoComplete="new-password"
          hint={PASSWORD_HINT}
          error={errors.password}
        />
        {state.ok === false && <FormMessage state={state} />}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <LinkButton href="/usuarios" variant="secondary">
            Cancelar
          </LinkButton>
          <SubmitButton pending={pending}>Crear usuario</SubmitButton>
        </div>
      </Card>
    </form>
  );
}

export function EditUserForm({
  action,
  user,
  isSelf,
}: {
  action: Action;
  user: { name: string; email: string; phone: string | null; role: Role; active: boolean };
  isSelf: boolean;
}) {
  const { state, pending, onSubmit } = useFormAction(action);
  const errors = state.fieldErrors ?? {};
  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <Card className="space-y-4 p-5">
        <h2 className="font-semibold">Datos</h2>
        <TextField label="Nombre completo" name="name" defaultValue={user.name} error={errors.name} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Correo electrónico" name="email" type="email" defaultValue={user.email} error={errors.email} />
          <TextField label="Teléfono" name="phone" type="tel" defaultValue={user.phone ?? ""} error={errors.phone} />
        </div>
        <SelectField
          label="Rol"
          name="role"
          defaultValue={user.role}
          options={ROLE_OPTIONS}
          error={errors.role}
          disabled={isSelf}
          hint={isSelf ? "No puedes cambiar tu propio rol." : undefined}
        />
        {/* Un select deshabilitado no se envía: se conserva el valor actual. */}
        {isSelf && <input type="hidden" name="role" value={user.role} />}
        {isSelf ? (
          <input type="hidden" name="active" value="true" />
        ) : (
          <CheckboxField
            label="Cuenta activa"
            name="active"
            defaultChecked={user.active}
            description="Una cuenta inactiva no puede iniciar sesión."
          />
        )}
        <FormMessage state={state} />
        <div className="flex justify-end">
          <SubmitButton pending={pending}>Guardar cambios</SubmitButton>
        </div>
      </Card>
    </form>
  );
}

export function ResetPasswordForm({ action }: { action: Action }) {
  const formRef = useRef<HTMLFormElement>(null);
  const { state, pending, onSubmit } = useFormAction(async (prev, formData) => {
    const result = await action(prev, formData);
    if (result.ok) formRef.current?.reset();
    return result;
  });
  return (
    <form ref={formRef} method="post" onSubmit={onSubmit} noValidate>
      <Card className="space-y-4 p-5">
        <h2 className="font-semibold">Restablecer contraseña</h2>
        <TextField
          label="Nueva contraseña"
          name="password"
          type="password"
          autoComplete="new-password"
          hint={PASSWORD_HINT}
          error={state.fieldErrors?.password}
        />
        <FormMessage state={state} />
        <div className="flex justify-end">
          <SubmitButton pending={pending} variant="secondary">
            Restablecer
          </SubmitButton>
        </div>
      </Card>
    </form>
  );
}
