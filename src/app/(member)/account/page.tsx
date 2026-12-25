import type { Metadata } from "next";
import Link from "next/link";
import { effectiveTier, requireUser } from "@/lib/auth/session";
import { hasPaidAccess } from "@/lib/auth/entitlements";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { fmt } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { openBillingPortal, setEmailAlerts } from "./actions";
import { SettingsForm } from "./settings-form";
import { WITHDRAWAL_LABEL, WITHDRAWAL_PATH } from "@/lib/withdrawal/model";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.account.page.title };
}

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ checkout?: string; billing?: string }> }) {
  const { profile } = await requireUser("/account");
  const sp = await searchParams;
  const { t, locale } = await getI18n();
  const A = t.account.page;
  const tier = effectiveTier(profile);
  const paid = hasPaidAccess(profile); // admin inclus, même sans abonnement Stripe
  const billing = sp.billing && sp.billing in t.account.billing ? t.account.billing[sp.billing as keyof typeof t.account.billing] : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">{A.title}</h1>
        <Link href="/account/password" className="btn-secondary">
          {t.common.login.changeLink}
        </Link>
      </div>

      {sp.checkout === "success" && (
        <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {A.checkoutSuccess}
        </p>
      )}
      {billing && (
        <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {billing}
        </p>
      )}

      {profile.subscription_status === "past_due" && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3">
          <p className="text-sm text-amber-900">
            <strong>{A.pastDueStrong}</strong> {fmt(A.pastDue, { tier: t.labels.tier[profile.subscription_tier] })}
          </p>
          {profile.stripe_customer_id && (
            <form action={openBillingPortal}>
              <button className="btn" type="submit">
                {A.updateCard}
              </button>
            </form>
          )}
        </div>
      )}
      {(profile.subscription_status === "unpaid" || profile.subscription_status === "canceled" || profile.subscription_status === "paused") &&
        profile.role !== "admin" && (
          <p role="status" className="rounded-md bg-slate-100 px-3 py-2 text-sm text-ink-soft">
            {fmt(A.ended, { status: t.labels.subscriptionStatus[profile.subscription_status].toLowerCase() })}
          </p>
        )}

      <section className="card space-y-4">
        <h2 className="font-semibold">{A.subscription}</h2>
        <dl className="grid gap-2 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-slate-500">{A.effectivePlan}</dt>
            <dd className="font-semibold">{profile.role === "admin" && tier === "free" ? A.adminAccess : t.labels.tier[tier]}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{A.status}</dt>
            <dd>{t.labels.subscriptionStatus[profile.subscription_status]}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{A.role}</dt>
            <dd>{t.labels.role[profile.role]}</dd>
          </div>
        </dl>

        {!paid && <p className="text-sm text-ink-soft">{t.account.upgrade.paidNote}</p>}

        <div className="flex flex-wrap gap-3">
          {!paid && (
            <Link href="/upgrade" className="btn">
              {A.upgrade}
            </Link>
          )}
          {profile.stripe_customer_id && (
            <form action={openBillingPortal}>
              <button className="btn-secondary" type="submit">
                {A.manage}
              </button>
            </form>
          )}
        </div>
        <Link href={WITHDRAWAL_PATH} className="inline-block text-sm font-semibold underline underline-offset-2">{WITHDRAWAL_LABEL[locale]}</Link>
        <p className="text-xs text-slate-500">{A.stripeNote}</p>
      </section>

      <section className="card space-y-3" aria-labelledby="language-title">
        <h2 id="language-title" className="font-semibold">
          {A.language}
        </h2>
        <p className="text-sm text-ink-soft">{t.common.locale.settingsHelp}</p>
        <LocaleSwitcher variant="settings" />
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">{A.learning}</h2>
          <p className="text-sm text-ink-soft">
            {fmt(A.learningSummary, {
              path: profile.onboarding_path ? t.labels.onboardingPath[profile.onboarding_path] : A.notChosen,
              declared: profile.self_declared_level ? t.labels.level[profile.self_declared_level] : "—",
              computed: profile.effective_level ? t.labels.level[profile.effective_level] : "—",
            })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/questionnaire" className="btn-secondary">
            {t.guide.questionnaire.ctaEdit}
          </a>
          <a href="/onboarding" className="btn-secondary">
            {A.edit}
          </a>
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">{A.alerts}</h2>
        <p className="text-sm text-ink-soft">{A.alertsIntro}</p>
        {!paid && (
          <p role="note" className="text-sm text-ink-soft">
            {A.alertsFree}
          </p>
        )}
        {profile.email_suppressed_at ? (
          <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {fmt(A.suppressed, { reason: profile.email_suppression_reason === "complaint" ? A.complaint : A.bounce })}
          </p>
        ) : (
          <form action={setEmailAlerts} className="flex flex-wrap items-center gap-3">
            <span className="text-sm">
              {A.alertsStatus} <strong>{profile.email_alerts_opt_out ? A.off : A.on}</strong>
            </span>
            <input type="hidden" name="enable" value={profile.email_alerts_opt_out ? "true" : "false"} />
            <button type="submit" className="btn-secondary">
              {profile.email_alerts_opt_out ? A.enable : A.disable}
            </button>
          </form>
        )}
      </section>

      <section className="card">
        <h2 className="mb-4 font-semibold">{A.preferences}</h2>
        <SettingsForm profile={profile} />
      </section>
    </div>
  );
}
