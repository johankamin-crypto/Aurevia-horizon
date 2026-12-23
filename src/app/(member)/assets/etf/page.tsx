import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { canUseFeature, upgradePath } from "@/lib/auth/entitlements";
import { getReferencePage, journalCurrency, officialUrl } from "@/lib/reference/queries";
import { fmt, INTL_TAG } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { formatIsoDate } from "@/lib/domain/dates";
import { addReferenceToJournal } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.reference.metaTitle };
}

/**
 * Référentiel officiel des ETF cotés à Paris (registre ESMA FIRDS).
 * Liste brute : ni cours, ni analyse, ni classement. Le lien mène à la page officielle
 * de la place de cotation ; « Ajouter au journal » ouvre le formulaire habituel du journal.
 */
export default async function ReferenceEtfPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; error?: string }>;
}) {
  const { profile } = await requireUser("/assets/etf");
  const sp = await searchParams;
  const { t, locale } = await getI18n();
  const R = t.reference;
  const canJournal = canUseFeature(profile, "journal");
  const { items, total, page, pageCount, q, dataAsOf } = await getReferencePage(sp.q, sp.page);
  const nf = new Intl.NumberFormat(INTL_TAG[locale]);
  const errorText = sp.error === "currency" ? R.currencyUnsupported : sp.error === "rate_limited" ? R.rateLimited : sp.error ? R.addError : null;
  const pageHref = (p: number) => `/assets/etf?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) }).toString()}`;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link href="/assets" className="text-sm">
          ← {R.editorialLink}
        </Link>
        <h1 className="text-2xl font-semibold">{R.title}</h1>
        <p className="text-sm text-ink-soft">{R.intro}</p>
        <p role="note" className="rounded-xl bg-gold-soft px-3 py-2 text-sm text-ink">
          {R.peaNote}
        </p>
      </div>

      <form method="get" action="/assets/etf" className="card flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <label htmlFor="ref-q" className="label">
            {R.search}
          </label>
          <input id="ref-q" name="q" type="search" defaultValue={q ?? ""} placeholder={R.searchPlaceholder} className="field w-full" maxLength={80} />
        </div>
        <button type="submit" className="btn">
          {R.submit}
        </button>
        {q && (
          <Link href="/assets/etf" className="btn-secondary">
            {R.reset}
          </Link>
        )}
      </form>

      {errorText && (
        <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {errorText}
        </p>
      )}

      <p className="text-sm text-slate-500">{q ? fmt(R.countFiltered, { n: nf.format(total), q }) : fmt(R.count, { n: nf.format(total) })}</p>

      {items.length === 0 ? (
        <p className="card text-sm text-slate-500">{q ? R.empty : R.emptyAll}</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {items.map((it) => {
            const href = officialUrl(it.isin, it.venue_mic, locale);
            const journalable = journalCurrency(it.venue_mic, it.currency) !== null;
            return (
              <li key={it.isin} className="card flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="min-w-0 break-words font-semibold leading-snug">{it.name}</h2>
                  <span className="shrink-0 text-xs text-slate-500" title={R.currency}>{fmt(R.fundCurrency, { c: it.currency })}</span>
                </div>
                <p className="text-sm text-slate-500">
                  <span className="font-mono">{it.isin}</span> · {R.venue} {it.venue_mic}
                  {it.first_trade_date ? ` · ${fmt(R.since, { date: formatIsoDate(it.first_trade_date) })}` : ""}
                </p>
                <div className="flex flex-wrap gap-2">
                  {href && (
                    <a href={href} target="_blank" rel="noopener noreferrer" className="btn-secondary" title={R.officialHint}>
                      {R.official} ↗
                    </a>
                  )}
                  {journalable &&
                    (canJournal ? (
                      <form action={addReferenceToJournal}>
                        <input type="hidden" name="isin" value={it.isin} />
                        <button type="submit" className="btn-aurore">
                          {R.addToJournal}
                        </button>
                      </form>
                    ) : (
                      <Link href={upgradePath("journal", "/assets/etf")} className="btn-ghost">
                        {R.addToJournalLocked}
                      </Link>
                    ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {pageCount > 1 && (
        <nav className="flex flex-wrap items-center justify-between gap-3 text-sm" aria-label={fmt(R.page, { page, count: pageCount })}>
          {page > 1 ? <Link href={pageHref(page - 1)}>{R.prev}</Link> : <span />}
          <span className="text-slate-500">{fmt(R.page, { page, count: pageCount })}</span>
          {page < pageCount ? <Link href={pageHref(page + 1)}>{R.next}</Link> : <span />}
        </nav>
      )}

      {dataAsOf && <p className="text-xs text-slate-500">{fmt(R.source, { date: formatIsoDate(dataAsOf) })}</p>}
    </div>
  );
}
