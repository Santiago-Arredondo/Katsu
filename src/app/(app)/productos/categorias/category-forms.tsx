"use client";

import { useRef, useState, useTransition } from "react";
import { TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { FormMessage, SubmitButton, TextField } from "@/components/ui/form";
import { useFormAction } from "@/components/ui/use-form-action";
import { deleteCategoryAction, saveCategoryAction } from "@/server/actions/products";

export function NewCategoryForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const { state, pending, onSubmit } = useFormAction(async (prev, formData) => {
    const result = await saveCategoryAction(null, prev, formData);
    if (result.ok) formRef.current?.reset();
    return result;
  });
  return (
    <form ref={formRef} method="post" onSubmit={onSubmit} noValidate className="space-y-3">
      <div className="grid grid-cols-[1fr_6rem] gap-3 sm:grid-cols-[1fr_6rem_auto] sm:items-end">
        <TextField label="Nombre" name="name" placeholder="Ej. Rolls especiales" error={state.fieldErrors?.name} />
        <TextField label="Orden" name="sortOrder" inputMode="numeric" defaultValue="0" error={state.fieldErrors?.sortOrder} />
        <SubmitButton pending={pending} className="col-span-2 sm:col-span-1">
          Agregar
        </SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function CategoryRow({
  category,
}: {
  category: { id: string; name: string; sortOrder: number; products: number };
}) {
  const [editing, setEditing] = useState(false);
  const [deleting, startDelete] = useTransition();
  const [error, setError] = useState<string>();
  const { state, pending, onSubmit } = useFormAction(async (prev, formData) => {
    const result = await saveCategoryAction(category.id, prev, formData);
    if (result.ok) setEditing(false);
    return result;
  });

  if (editing) {
    return (
      <li className="p-4">
        <form method="post" onSubmit={onSubmit} noValidate className="space-y-3">
          <div className="grid grid-cols-[1fr_6rem] gap-3">
            <TextField label="Nombre" name="name" defaultValue={category.name} error={state.fieldErrors?.name} />
            <TextField
              label="Orden"
              name="sortOrder"
              inputMode="numeric"
              defaultValue={String(category.sortOrder)}
              error={state.fieldErrors?.sortOrder}
            />
          </div>
          {state.ok === false && <FormMessage state={state} />}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setEditing(false)}>
              Cancelar
            </Button>
            <SubmitButton pending={pending} size="sm">
              Guardar
            </SubmitButton>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="px-4 py-3">
      <div className="flex items-center gap-3">
        <span className="w-8 text-sm text-ink-700/70 tabular-nums">{category.sortOrder}</span>
        <span className="flex-1 font-medium">
          {category.name}
          <span className="ml-2 text-sm font-normal text-ink-700/70">
            {category.products} {category.products === 1 ? "producto" : "productos"}
          </span>
        </span>
        <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
          Editar
        </Button>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Eliminar ${category.name}`}
          disabled={deleting}
          onClick={() => {
            if (!window.confirm(`¿Eliminar la categoría "${category.name}"?`)) return;
            startDelete(async () => {
              const result = await deleteCategoryAction(category.id);
              setError(result.ok ? undefined : result.message);
            });
          }}
        >
          <TrashIcon className="size-4 text-red-700" />
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </li>
  );
}
