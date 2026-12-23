"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { initialActionState, type ActionState } from "@/lib/action-state";

/**
 * Envuelve useActionState enviando el formulario desde onSubmit.
 * React reinicia los formularios que usan `action={...}` al terminar la
 * acción; así, si hay errores de validación, el usuario conserva lo escrito.
 */
export function useFormAction(
  action: (state: ActionState, formData: FormData) => Promise<ActionState>,
  { confirm }: { confirm?: (submitter: HTMLElement | null) => boolean } = {},
) {
  const [state, dispatch, pending] = useActionState(action, initialActionState);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    if (confirm && !confirm(submitter)) return;
    const formData = new FormData(event.currentTarget, submitter);
    startTransition(() => dispatch(formData));
  }

  return { state, pending, onSubmit };
}
