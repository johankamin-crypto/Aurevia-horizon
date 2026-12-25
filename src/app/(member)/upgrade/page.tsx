import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { accessSituation, isPaidFeature, PAID_FEATURES, type PaidFeature } from "@/lib/auth/entitlements";
import { fmt } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { safeNextPath } from "@/lib/safe-redirect";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { openBillingPortal, startCheckout } from "../account/actions";
import { checkoutMode } from "@/lib/billing/checkout";
import { LEGAL_UPDATED_AT } from "@/lib/legal/version";
import { deleteMyJournalData } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.account.upgrade.title };
}

/*
 * Écran d'offre / mise à niveau.
 * - Accessible à TOUT membre connecté (requireUser uniquement) : c'est la cible
 *   des redirections de requireFeature, il ne peut donc jamais lui-même rediriger
 *   vers une route payante => aucune boucle possible.
 * - Ne redirige jamais automatiquement : le lien « Continuer » est un clic.
 * - Aucun prix inventé : Stripe affiche le prix et les conditions avant validation.
 */

function CheckoutButton({ tier, interval, label, primary, next, acceptLabel, termsLabel }: { tier: "investor" | "pro"; interval: "monthly" | "yearly"; label: string; primary?: boolean; next: string | null; acceptLabel: string; termsLabel: string }) {
  return (
    <form action={startCheckout}>
      <input type="hidden" name="tier" value={tier} />
      <input type="hidden" name="interval" value={interval} />
      <input type="hidden" name="origin" value="upgrade" />
      {next && <input type="hidden" name="next" value={next} />}
      <label className="mb-2 flex items-start gap-2 text-xs">
        <input type="checkbox" name="terms" value={LEGAL_UPDATED_AT} required className="mt-1" />
        <span>{acceptLabel} <Link href="/cgv" target="_blank" rel="noopener noreferrer" className="underline">{termsLabel}</Link></span>
      </label>
      <button type="submit" className={primary ? "btn w-full" : "btn-secondary w-full"}>
        {label}
      </button>
    </form>
  );
}

export default async function UpgradePage({
  searchParams,
}: {
  searchParams: Promise<{ feature?: string; next?: string; checkout?: string; billing?: string; deleted?: string }>;
}) {
  const { profile } = await requireUser("/upgrade");
  const sp = await searchParams;
  const { t } = await getI18n();
  const U = t.account.upgrade;
  const paymentEnabled=checkoutMode()!==null;
  const billing = sp.billing && Object.hasOwn(t.account.billing,sp.billing) ? t.account.billing[sp.billing as keyof typeof t.account.billing] : null;
  const DELETE_MESSAGES: Record<string, { tone: "ok" | "warn"; text: string }> = {
    "1": { tone: "ok", text: U.deletedOk },
    confirm: { tone: "warn", text: U.deletedConfirm },
    rate_limited: { tone: "warn", text: U.deletedRate },
    error: { tone: "warn", text: U.deletedError },
  };
  const freeForever = [U.free1, U.free2, U.free3, U.free4, U.free6, U.free5];
  const feature = isPaidFeature(sp.feature) ? sp.feature : null;
  const rawNext = sp.next ? safeNextPath(sp.next, "") : "";
  const next = rawNext && !rawNext.startsWith("/upgrade") ? rawNext : null;
  const situation = accessSituation(profile);
  const deleteMessage = sp.deleted ? DELETE_MESSAGES[sp.deleted] : undefined;
  const hasAccess = situation === "admin" || situation === "paid" || situation === "paid_past_due";

  // Données conservées d'un ancien abonné (lecture autorisée par la RLS, sans fonction payante)
  let keptLines = 0;
  let keptReviews = 0;
  if (!hasAccess) {
    const supabase = await createSupabaseServerClient();
    const [lines, reviews] = await Promise.all([
      supabase.from("investment_journal_entries").select("id", { count: "exact", head: true }),
      supabase.from("journal_reviews").select("id", { count: "exact", head: true }),
    ]);
    keptLines = lines.count ?? 0;
    keptReviews = reviews.count ?? 0;
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">{U.title}</h1>
        <p className="text-sm text-ink-soft">{U.intro}</p>
      </div>

      {sp.checkout === "success" && (
        <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {U.checkoutSuccess}
        </p>
      )}
      {sp.checkout === "cancel" && (
        <p role="status" className="rounded-md bg-slate-100 px-3 py-2 text-sm text-ink-soft">
          {U.checkoutCancel}
        </p>
      )}
      {billing && (
        <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {billing}
        </p>
      )}
      {deleteMessage && (
        <p
          role={deleteMessage.tone === "ok" ? "status" : "alert"}
          className={`rounded-md px-3 py-2 text-sm ${deleteMessage.tone === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}
        >
          {deleteMessage.text}
        </p>
      )}

      {feature && !hasAccess && (
        <p role="note" className="rounded-md border border-gold/40 bg-gold-soft px-3 py-2 text-sm text-ink">
          {fmt(U.featureNote, { feature: t.account.features[feature] })}
        </p>
      )}

      {/* ------------------------------------------------ situation du compte */}
      {situation === "admin" && (
        <p role="status" className="card text-sm">
          {U.admin}
        </p>
      )}
      {situation === "paid" && (
        <p role="status" className="card text-sm">
          {fmt(U.paid, { tier: t.labels.tier[profile.subscription_tier] })}
        </p>
      )}
      {situation === "paid_past_due" && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3">
          <p className="text-sm text-amber-900">
            <strong>{U.pastDueStrong}</strong> {U.pastDue}
          </p>
          {profile.stripe_customer_id && (
            <form action={openBillingPortal}>
              <button className="btn" type="submit">
                {t.account.page.updateCard}
              </button>
            </form>
          )}
        </div>
      )}
      {situation === "free_subscription_ended" && (
        <p role="status" className="card text-sm">
          {fmt(U.ended, { status: t.labels.subscriptionStatus[profile.subscription_status].toLowerCase() })}
          {keptLines > 0 ? ` ${fmt(U.kept, { lines: keptLines, reviews: keptReviews })}` : ""}
        </p>
      )}

      {hasAccess && next && (
        <Link href={next} className="btn inline-block">
          {U.continue}
        </Link>
      )}

      {/* ------------------------------------------------ comparatif */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="card space-y-3">
          <h2 className="font-semibold">{U.freeTitle}</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {freeForever.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <Link href="/learn" className="btn-secondary inline-block">
            {U.continueLearning}
          </Link>
        </section>

        <section className="card space-y-3">
          <h2 className="font-semibold">{U.paidTitle}</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {(Object.keys(PAID_FEATURES) as PaidFeature[]).map((key) => (
              <li key={key}>{t.account.features[key]}</li>
            ))}
          </ul>
          <p className="text-xs text-slate-500">{U.paidNote}</p>
          {!hasAccess && billing && (
            <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
              {billing}
            </p>
          )}
          {!hasAccess && !paymentEnabled && <p role="status" className="text-sm text-ink-soft">{t.account.billing.not_configured}</p>}
          {!hasAccess && paymentEnabled && (
            <div className="grid gap-2 sm:grid-cols-2">
              <CheckoutButton tier="investor" interval="monthly" label={U.investorMonthly} primary next={next} acceptLabel={U.acceptTerms} termsLabel={U.termsLink} />
              <CheckoutButton tier="investor" interval="yearly" label={U.investorYearly} next={next} acceptLabel={U.acceptTerms} termsLabel={U.termsLink} />
            </div>
          )}
          {situation === "paid" && profile.stripe_customer_id && (
            <form action={openBillingPortal}>
              <button className="btn-secondary" type="submit">
                {U.manage}
              </button>
            </form>
          )}
        </section>
      </div>

      {/* ------------------------------------------------ suppression volontaire */}
      {!hasAccess && keptLines > 0 && (
        <details className="card">
          <summary className="cursor-pointer text-sm font-semibold">{U.deleteSummary}</summary>
          <form action={deleteMyJournalData} className="mt-3 space-y-2">
            <p className="text-sm text-ink-soft">{fmt(U.deleteText, { lines: keptLines, reviews: keptReviews })}</p>
            <label htmlFor="confirm-delete" className="sr-only">
              {U.confirmLabel}
            </label>
            <input id="confirm-delete" name="confirm" className="field max-w-xs" autoComplete="off" required placeholder={U.confirmWord} />
            <button type="submit" className="btn-danger">
              {U.deleteButton}
            </button>
          </form>
        </details>
      )}
    </div>
  );
}
