"use client";

import { useActionState } from "react";
import { savePassword } from "./actions";
import { initialActionState } from "@/lib/actions";
import { ActionForm, FormMessage, SubmitButton } from "@/components/ui";
import { useI18n } from "@/components/i18n-provider";

export function PasswordForm({ next }: { next: string | null }) {
  const [state, action] = useActionState(savePassword, initialActionState);
  const { t } = useI18n();
  const L = t.common.login;
  return (
    <ActionForm action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <div>
        <label htmlFor="password" className="label">
          {L.newPassword}
        </label>
        <input id="password" name="password" type="password" required minLength={10} maxLength={72} autoComplete="new-password" className="field" />
      </div>
      <div>
        <label htmlFor="confirm" className="label">
          {L.confirmPassword}
        </label>
        <input id="confirm" name="confirm" type="password" required minLength={10} maxLength={72} autoComplete="new-password" className="field" />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel={t.common.ui.saving}>{L.savePassword}</SubmitButton>
    </ActionForm>
  );
}
