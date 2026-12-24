"use client";

import { useActionState, useState } from "react";
import { requestMagicLink, signInWithPassword } from "./actions";
import { initialActionState } from "@/lib/actions";
import { FormMessage, SubmitButton, ActionForm } from "@/components/ui";
import { ShowPasswordToggle } from "@/components/show-password-toggle";
import { useI18n } from "@/components/i18n-provider";

/**
 * Connexion habituelle : e-mail + mot de passe.
 * Le lien par e-mail ne sert qu'à la première connexion et au mot de passe oublié ;
 * il mène ensuite au choix du mot de passe.
 */
export function LoginForm({ next }: { next: string }) {
  const [pwState, pwAction] = useActionState(signInWithPassword, initialActionState);
  const [linkState, linkAction] = useActionState(requestMagicLink, initialActionState);
  const [showPassword, setShowPassword] = useState(false);
  const { t } = useI18n();
  const L = t.common.login;

  return (
    <div className="space-y-6">
      <ActionForm action={pwAction} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <div>
          <label htmlFor="email" className="label">
            {L.email}
          </label>
          <input id="email" name="email" type="email" required autoComplete="username" className="field" maxLength={254} />
        </div>
        <div>
          <label htmlFor="password" className="label">
            {L.password}
          </label>
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            className="field"
            maxLength={200}
          />
          <ShowPasswordToggle id="show-password" checked={showPassword} onChange={setShowPassword} label={L.showPassword} />
        </div>
        <FormMessage state={pwState} />
        <SubmitButton pendingLabel={t.common.ui.loading}>{L.passwordSubmit}</SubmitButton>
      </ActionForm>

      <details className="group rounded-2xl bg-paper p-4">
        <summary className="cursor-pointer list-none text-sm font-bold text-gold marker:hidden">
          <span className="underline-offset-4 group-open:underline">{L.firstTime}</span>
        </summary>
        <div className="mt-3 space-y-3">
          <p className="text-sm text-ink-soft">{L.firstTimeHelp}</p>
          <ActionForm action={linkAction} className="space-y-3">
            <input type="hidden" name="next" value={next} />
            <div>
              <label htmlFor="link-email" className="label">
                {L.email}
              </label>
              <input id="link-email" name="email" type="email" required autoComplete="email" className="field" maxLength={254} />
            </div>
            <FormMessage state={linkState} />
            <button type="submit" className="btn-secondary">
              {L.submit}
            </button>
          </ActionForm>
        </div>
      </details>
    </div>
  );
}
