"use client";

import { useActionState, useState } from "react";
import { savePassword } from "./actions";
import { initialActionState } from "@/lib/actions";
import { ActionForm, FormMessage, SubmitButton } from "@/components/ui";
import { ShowPasswordToggle } from "@/components/show-password-toggle";
import { useI18n } from "@/components/i18n-provider";

export function PasswordForm({ next }: { next: string | null }) {
  const [state, action] = useActionState(savePassword, initialActionState);
  const [showPassword, setShowPassword] = useState(false);
  const { t } = useI18n();
  const L = t.common.login;
  const type = showPassword ? "text" : "password";
  return (
    <ActionForm action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <div>
        <label htmlFor="password" className="label">
          {L.newPassword}
        </label>
        <input id="password" name="password" type={type} required minLength={10} maxLength={72} autoComplete="new-password" className="field" />
      </div>
      <div>
        <label htmlFor="confirm" className="label">
          {L.confirmPassword}
        </label>
        <input id="confirm" name="confirm" type={type} required minLength={10} maxLength={72} autoComplete="new-password" className="field" />
        <ShowPasswordToggle id="show-password" checked={showPassword} onChange={setShowPassword} label={L.showPassword} />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel={t.common.ui.saving}>{L.savePassword}</SubmitButton>
    </ActionForm>
  );
}
