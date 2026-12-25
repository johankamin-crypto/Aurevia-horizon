"use client";

import Link from "next/link";
import { LEGAL_UPDATED_AT } from "@/lib/legal/version";
import { useActionState, useState } from "react";
import { requestMagicLink, requestPasswordReset, signInWithPassword } from "./actions";
import { initialActionState } from "@/lib/actions";
import { FormMessage, SubmitButton, ActionForm } from "@/components/ui";
import { ShowPasswordToggle } from "@/components/show-password-toggle";
import { useI18n } from "@/components/i18n-provider";

/**
 * Connexion habituelle : e-mail + mot de passe.
 * « Mot de passe oublié ? » envoie un lien à usage unique qui ouvre le choix d'un
 * nouveau mot de passe (sans créer de compte). « Première connexion ? » envoie le
 * même type de lien et crée le compte si besoin.
 */
export function LoginForm({ next, startWithSignup = false }: { next: string; startWithSignup?: boolean }) {
  const [pwState, pwAction] = useActionState(signInWithPassword, initialActionState);
  const [linkState, linkAction] = useActionState(requestMagicLink, initialActionState);
  const [resetState, resetAction] = useActionState(requestPasswordReset, initialActionState);
  const [showPassword, setShowPassword] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [email, setEmail] = useState("");
  const { t } = useI18n();
  const L = t.common.login;

  const signIn = (
    <>
      <ActionForm action={pwAction} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <div>
          <label htmlFor="email" className="label">
            {L.email}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="username"
            className="field"
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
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
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <ShowPasswordToggle id="show-password" checked={showPassword} onChange={setShowPassword} label={L.showPassword} />
            <button
              type="button"
              className="mt-2 min-h-[44px] text-sm font-bold text-gold underline-offset-4 hover:underline"
              aria-expanded={resetOpen}
              aria-controls="reset-panel"
              onClick={() => setResetOpen((v) => !v)}
            >
              {L.forgotPassword}
            </button>
          </div>
        </div>
        <FormMessage state={pwState} />
        <SubmitButton pendingLabel={t.common.ui.loading}>{L.passwordSubmit}</SubmitButton>
      </ActionForm>

      {resetOpen && (
        <section id="reset-panel" aria-labelledby="reset-title" className="rounded-2xl bg-paper p-4">
          <h2 id="reset-title" className="text-base font-bold text-ink">
            {L.resetTitle}
          </h2>
          <p className="mt-1 text-sm text-ink-soft">{L.resetHelp}</p>
          <ActionForm action={resetAction} className="mt-3 space-y-3">
            <input type="hidden" name="next" value={next} />
            <div>
              <label htmlFor="reset-email" className="label">
                {L.email}
              </label>
              <input
                id="reset-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                className="field"
                maxLength={254}
                defaultValue={email}
              />
            </div>
            <FormMessage state={resetState} />
            <div className="flex flex-wrap items-center gap-3">
              <SubmitButton pendingLabel={t.common.ui.loading}>{L.resetSubmit}</SubmitButton>
              <button type="button" className="btn-secondary" onClick={() => setResetOpen(false)}>
                {L.resetCancel}
              </button>
            </div>
          </ActionForm>
        </section>
      )}
    </>
  );

  // Création de compte : lien à usage unique (bouton principal quand elle passe en premier)
  const signUp = (buttonClass: "btn" | "btn-secondary") => (
    <ActionForm action={linkAction} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="link-email" className="label">
          {L.email}
        </label>
        <input id="link-email" name="email" type="email" required autoComplete="email" className="field" maxLength={254} />
      </div>
      <label className="flex items-start gap-2 text-xs text-ink-soft">
        <input type="checkbox" name="adult_terms" value={LEGAL_UPDATED_AT} required className="mt-1" />
        <span>{L.acceptTerms} <Link href="/cgv" target="_blank" rel="noopener noreferrer" className="underline">{L.termsLink}</Link> · <Link href="/confidentialite" target="_blank" rel="noopener noreferrer" className="underline">{L.privacyLink}</Link></span>
      </label>
      <FormMessage state={linkState} />
      <button type="submit" className={buttonClass}>
        {buttonClass === "btn" ? L.signupSubmit : L.submit}
      </button>
    </ActionForm>
  );

  return (
    <div className="space-y-6">
      {startWithSignup ? (
        <>
          <section aria-label={L.signupTitle} className="rounded-2xl bg-paper p-4">
            <div className="space-y-3">{signUp("btn")}</div>
          </section>
          <details className="group rounded-2xl border border-line p-4">
            <summary className="cursor-pointer list-none text-sm font-bold text-gold marker:hidden">
              <span className="underline-offset-4 group-open:underline">{L.haveAccount}</span>
            </summary>
            <div className="mt-4 space-y-6">{signIn}</div>
          </details>
        </>
      ) : (
        <>
          {signIn}

          <details className="group rounded-2xl bg-paper p-4">
            <summary className="cursor-pointer list-none text-sm font-bold text-gold marker:hidden">
              <span className="underline-offset-4 group-open:underline">{L.firstTime}</span>
            </summary>
            <div className="mt-3 space-y-3">
              <p className="text-sm text-ink-soft">{L.firstTimeHelp}</p>
              {signUp("btn-secondary")}
            </div>
          </details>
        </>
      )}
    </div>
  );
}
