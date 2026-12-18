"use client";

import { useActionState } from "react";
import { requestMagicLink } from "./actions";
import { initialActionState } from "@/lib/actions";
import { FormMessage, SubmitButton, ActionForm } from "@/components/ui";
import { useI18n } from "@/components/i18n-provider";

export function LoginForm({ next }: { next: string }) {
  const [state, formAction] = useActionState(requestMagicLink, initialActionState);
  const { t } = useI18n();
  return (
    <ActionForm action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="email" className="label">
          {t.common.login.email}
        </label>
        <input id="email" name="email" type="email" required autoComplete="email" className="field" maxLength={254} />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel={t.common.ui.sending}>{t.common.login.submit}</SubmitButton>
    </ActionForm>
  );
}
