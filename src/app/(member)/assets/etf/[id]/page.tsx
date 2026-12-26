import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getReferenceById, getLinkedEditorialAsset, journalCurrency, officialLink, registryUrl } from "@/lib/reference/queries";
import { referenceHref, uniqueVenues, validReferenceId } from "@/lib/reference/identity";
import { requireUser } from "@/lib/auth/session";
import { canUseFeature, upgradePath } from "@/lib/auth/entitlements";
import { formatIsoDate } from "@/lib/domain/dates";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/config";
import { addReferenceToJournal } from "../actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  // Never query member-only data for metadata before session verification.
  return { title: t.reference.identityTitle, robots: { index: false, follow: false } };
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="flex flex-wrap justify-between gap-2 border-b border-slate-100 py-2 last:border-0"><dt className="text-sm text-slate-500">{label}</dt><dd className="text-sm font-medium">{value}</dd></div>;
}

export default async function ReferenceIdentityPage({ params, searchParams }: { params: Promise<{id: string}>; searchParams: Promise<{error?: string}> }) {
  const { id } = await params;
  if (!validReferenceId(id)) notFound();
  const back = referenceHref(id);
  const { profile } = await requireUser(back);
  const sp = await searchParams;
  const ref = await getReferenceById(id);
  if (!ref) notFound();
  const [editorial, { t, locale }] = await Promise.all([getLinkedEditorialAsset(ref), getI18n()]);
  const R = t.reference;
  const D = t.assets.detail;
  const link = officialLink(ref, locale);
  const registry = registryUrl(ref);
  const sourceLabel = fmt(ref.market === "EU" ? R.sourceEu : ref.market === "BRVM" ? R.sourceBrvm : R.sourceUs, { date: formatIsoDate(ref.data_as_of) });
  const listHref = ref.market === "EU" ? "/assets/etf" : `/assets/etf?m=${ref.market.toLowerCase()}`;
  const error = sp.error === "currency" ? R.currencyUnsupported : sp.error === "rate_limited" ? R.rateLimited : sp.error ? R.addError : null;
  const currency = journalCurrency(ref);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href={listHref} className="text-sm underline">{R.backToRegister}</Link>
      <section className="card space-y-4" aria-labelledby="identity-title">
        <p className="w-fit rounded-full bg-gold-soft px-3 py-1 text-xs font-semibold">{R.identityBadge}</p>
        <h1 id="identity-title" className="text-2xl font-semibold break-words">{ref.name}</h1>
        <p className="text-sm text-ink-soft">{R.identityIntro}</p>
        <dl>
          <Row label={D.isin} value={ref.isin ? <code>{ref.isin}</code> : R.notProvided} />
          <Row label={D.ticker} value={ref.ticker ? <code>{ref.ticker}</code> : R.notProvided} />
          <Row label={R.instrumentType} value={ref.instrument_type === "etf" ? t.labels.assetClass.etf_pea : ref.market === "BRVM" ? t.labels.assetClass.brvm : t.labels.assetClass.equity} />
          <Row label={R.marketLabel} value={t.labels.market[ref.market]} />
          <Row label={R.venue} value={uniqueVenues(ref.venues, ref.venue_mic).join(", ")} />
          <Row label={ref.instrument_type === "etf" ? R.fundCurrencyLabel : D.currency} value={ref.currency} />
          <Row label={R.journalCurrencyLabel} value={currency ?? R.notProvided} />
          <Row label={R.firstTrade} value={ref.first_trade_date ? formatIsoDate(ref.first_trade_date) : R.notProvided} />
          {ref.market === "EU" && <Row label={D.eligibility} value={ref.pea_eligible && ref.pea_verified_at ? R.peaBadge : R.peaUnknown} />}
          <Row label={R.identityDate} value={formatIsoDate(ref.data_as_of)} />
        </dl>
        <p className="text-xs text-slate-500">{sourceLabel}</p>
        <div className="flex flex-wrap gap-2">
          <a href={registry} target="_blank" rel="noopener noreferrer nofollow" className="btn-secondary">{R.officialSource} ↗</a>
          {link.href !== registry && <a href={link.href} target="_blank" rel="noopener noreferrer nofollow" className="btn-secondary">{link.site === "euronextParis" ? R.siteEuronextParis : link.site === "euronext" ? R.siteEuronext : link.site === "frankfurt" ? R.siteFrankfurt : R.siteEsma} ↗</a>}
        </div>
      </section>
      <section className="card space-y-3">
        <h2 className="text-lg font-semibold">{R.analysisTitle}</h2>
        {editorial ? <><p className="text-sm text-ink-soft">{R.enrichedAvailable}</p><Link href={`/assets/${editorial.id}`} className="btn">{R.openEnriched}</Link></> : <>
          <p role="note" className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">{R.analysisPending}</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-ink-soft">
            <li>{R.noQuote}</li><li>{R.noRiskMetrics}</li><li>{ref.instrument_type === "etf" ? R.noComposition : R.noFinancials}</li>
          </ul>
        </>}
        {ref.instrument_type === "etf" && !editorial && <p className="text-sm text-ink-soft">{R.overlapUnavailable}</p>}
      </section>
      {error && <p role="alert" className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">{error}</p>}
      {currency && (canUseFeature(profile, "journal") ? <form action={addReferenceToJournal} className="card">
        <input type="hidden" name="id" value={ref.id} />
        <input type="hidden" name="back" value={back} />
        <button type="submit" className="btn">{R.addToJournal}</button>
      </form> : <Link href={upgradePath("journal", back)} className="btn-secondary">{R.addToJournalLocked}</Link>)}
      <p className="text-xs text-slate-500">{R.notAdviceIdentity}</p>
    </div>
  );
}
