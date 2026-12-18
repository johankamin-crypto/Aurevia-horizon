"use client";

import { createContext, useContext, useTransition } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/actions";
import { useI18n } from "@/components/i18n-provider";

const PendingContext = createContext(false);

/** true pendant l'exécution de l'action du formulaire englobant. */
export function usePending(): boolean {
  const { pending } = useFormStatus();
  const transitionPending = useContext(PendingContext); // hooks toujours appelés dans le même ordre
  return pending || transitionPending;
}

/**
 * Formulaire branché sur une server action (useActionState) qui NE réinitialise PAS
 * les champs après la réponse : React 19 vide les champs non contrôlés après toute
 * action <form action>, y compris quand elle renvoie une erreur de validation.
 * Le bouton cliqué (name/value) est transmis via le « submitter ».
 */
export function ActionForm({
  action,
  children,
  ref,
  ...rest
}: { action: (formData: FormData) => void; ref?: React.Ref<HTMLFormElement> } & Omit<
  React.FormHTMLAttributes<HTMLFormElement>,
  "action" | "onSubmit"
>) {
  const [isPending, startTransition] = useTransition();
  return (
    <PendingContext.Provider value={isPending}>
      <form
        {...rest}
        ref={ref}
        onSubmit={(e) => {
          e.preventDefault();
          const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
          const formData = new FormData(e.currentTarget, submitter);
          startTransition(() => action(formData));
        }}
      >
        {children}
      </form>
    </PendingContext.Provider>
  );
}

export function SubmitButton({
  children,
  pendingLabel,
  variant = "primary",
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "secondary" | "danger";
}) {
  const pending = usePending();
  const { t } = useI18n();
  const cls = variant === "danger" ? "btn-danger" : variant === "secondary" ? "btn-secondary" : "btn";
  return (
    <button type="submit" className={cls} disabled={pending} aria-disabled={pending}>
      {pending ? (pendingLabel ?? t.common.ui.saving) : children}
    </button>
  );
}

export function FormMessage({ state }: { state: ActionState }) {
  const { tr } = useI18n();
  if (!state.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={`rounded-md px-3 py-2 text-sm ${state.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}
    >
      {tr(state.message)}
    </p>
  );
}

export function FieldError({ state, name }: { state: ActionState; name: string }) {
  const { tr } = useI18n();
  const messages = state.fieldErrors?.[name];
  if (!messages?.length) return null;
  return (
    <p className="mt-1 text-xs text-red-700" id={`${name}-error`}>
      {tr(messages[0])}
    </p>
  );
}
