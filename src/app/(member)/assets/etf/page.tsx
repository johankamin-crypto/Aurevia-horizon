import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { canUseFeature, upgradePath } from "@/lib/auth/entitlements";
import {
  getReferencePage,
  getActiveReferenceCount,
  journalCurrency,
  officialLink,
  parseReferenceFilters,
  REFERENCE_VENUES,
  type OfficialSite,
  type ReferenceFilters,
} from "@/lib/reference/queries";
import { fmt, INTL_TAG } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { rateLimit } from "@/lib/connectors/rate-limit";
import { formatIsoDate } from "@/lib/domain/dates";
import { addReferenceToJournal } from "./actions";
import { referenceHref, uniqueVenues } from "@/lib/reference/identity";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.reference.metaTitle };
}

function hrefFor(f: ReferenceFilters, patch: Partial<ReferenceFilters>): string {
  const n = { ...f, ...patch };
  const p = new URLSearchParams();
  if (n.market !== "eu") p.set("m", n.market);
  if (n.q) p.set("q", n.q);
  if (n.market === "eu" && n.venue !== "all") p.set("venue", n.venue);
  if (n.market === "eu" && n.pea) p.set("pea", "1");
  if (n.page > 1) p.set("page", String(n.page));
  const qs = p.toString();
  return qs ? `/assets/etf?${qs}` : "/assets/etf";
}

/**
 * Référentiel officiel : ETF de la zone euro (registre ESMA FIRDS) et sociétés de la BRVM.
 * Liste brute : ni cours, ni analyse, ni classement. Le lien mène à une page officielle ;
 * « Ajouter au journal » ouvre le formulaire habituel du journal.
 */
export default async function ReferencePage({
  searchParams,
}: {
  searchParams: Promise<{ m?: string; q?: string; venue?: string; pea?: string; page?: string; error?: string }>;
}) {
  const { profile } = await requireUser("/assets/etf");
  const sp = await searchParams;
  const { t, locale } = await getI18n();
  const R = t.reference;
  const parsed = parseReferenceFilters(sp);
  // Recherche texte non mise en cache : débit limité par membre (comme le catalogue)
  const searchLimited = Boolean(parsed.q) && !(await rateLimit("search", profile.id)).allowed;
  const f = searchLimited ? { ...parsed, q: null } : parsed;
  const canJournal = canUseFeature(profile, "journal");
  const [{ items, total, pageCount, dataAsOf }, allCount] = await Promise.all([getReferencePage(f), getActiveReferenceCount()]);
  const nf = new Intl.NumberFormat(INTL_TAG[locale]);
  const back = hrefFor(f, {});
  const errorText =
    sp.error === "currency" ? R.currencyUnsupported : sp.error === "rate_limited" || searchLimited ? R.rateLimited : sp.error ? R.addError : null;
  const siteLabel: Record<OfficialSite, string> = {
    euronextParis: R.siteEuronextParis,
    euronext: R.siteEuronext,
    frankfurt: R.siteFrankfurt,
    brvm: R.siteBrvm,
    sec: R.siteSec,
    esma: R.siteEsma,
  };
  const venueLabel: Record<string, string> = {
    XPAR: R.venueXPAR,
    XETA: R.venueXETA,
    ETFP: R.venueETFP,
    XAMS: R.venueXAMS,
    XBRU: "Euronext Bruxelles",
    XLIS: "Euronext Lisbonne",
    XMAD: "BME Madrid",
    XWBO: "Wiener Börse",
    XHEL: "Nasdaq Helsinki",
    XBRV: "BRVM",
    XNAS: "Nasdaq",
    XNYS: "NYSE",
    XASE: "NYSE American",
    BATS: "Cboe BZX",
  };
  const isEu = f.market === "eu";

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link href="/assets" className="text-sm">
          ← {R.editorialLink}
        </Link>
        <h1 className="text-2xl font-semibold">{R.title}</h1>
        <p className="text-sm text-ink-soft">{fmt(R.allIdentities, { n: nf.format(allCount) })}</p>
      </div>

      <nav className="flex gap-2" aria-label={R.title}>
        {(["eu", "us", "brvm"] as const).map((m) => (
          <Link
            key={m}
            href={hrefFor(f, { market: m, venue: "all", pea: false, page: 1, q: null })}
            aria-current={f.market === m ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${f.market === m ? "bg-gold-soft text-gold" : "bg-white text-ink-soft"}`}
          >
            {m === "eu" ? R.tabEu : m === "us" ? R.tabUs : R.tabBrvm}
          </Link>
        ))}
      </nav>

      <div className="space-y-2">
        <p className="text-sm text-ink-soft">
          {isEu ? R.introEu : f.market === "us" ? R.introUs : R.introBrvm} {R.notAdvice}
        </p>
        {isEu && (
          <p role="note" className="rounded-xl bg-gold-soft px-3 py-2 text-sm text-ink">
            {R.peaNote}
          </p>
        )}
      </div>

      <form method="get" action="/assets/etf" className="card grid gap-3 sm:grid-cols-[1fr_auto]">
        {!isEu && <input type="hidden" name="m" value={f.market} />}
        <div className="min-w-0">
          <label htmlFor="ref-q" className="label">
            {R.search}
          </label>
          <input id="ref-q" name="q" type="search" defaultValue={f.q ?? ""} placeholder={R.searchPlaceholder} className="field w-full" maxLength={80} />
        </div>
        {isEu && (
          <div>
            <label htmlFor="ref-venue" className="label">
              {R.venue}
            </label>
            <select id="ref-venue" name="venue" defaultValue={f.venue} className="field w-full">
              {REFERENCE_VENUES.map((v) => (
                <option key={v} value={v}>
                  {v === "all" ? R.venueAll : venueLabel[v]}
                </option>
              ))}
            </select>
          </div>
        )}
        {isEu && (
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" name="pea" value="1" defaultChecked={f.pea} />
            {R.peaOnly}
          </label>
        )}
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <button type="submit" className="btn">
            {R.submit}
          </button>
          {(f.q || f.venue !== "all" || f.pea) && (
            <Link href={hrefFor(f, { q: null, venue: "all", pea: false, page: 1 })} className="btn-secondary">
              {R.reset}
            </Link>
          )}
        </div>
      </form>

      {errorText && (
        <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {errorText}
        </p>
      )}

      <p className="text-sm text-slate-500">{fmt(R.count, { n: nf.format(total) })}</p>

      {items.length === 0 ? (
        <p className="card text-sm text-slate-500">{f.q || f.venue !== "all" || f.pea ? R.empty : R.emptyAll}</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {items.map((it) => {
            const link = officialLink(it, locale);
            const journalable = journalCurrency(it) !== null;
            return (
              <li key={it.id} className="card flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="min-w-0 break-words font-semibold leading-snug"><Link href={referenceHref(it.id)} className="hover:underline">{it.name}</Link></h2>
                  {isEu ? (
                    <span className="shrink-0 text-xs text-slate-500" title={R.currency}>
                      {fmt(R.fundCurrency, { c: it.currency })}
                    </span>
                  ) : (
                    <span className="shrink-0 text-xs text-slate-500">{f.market === "us" ? "USD" : "XOF"}</span>
                  )}
                </div>
                <p className="text-sm text-slate-500">
                  <span className="font-mono">{it.isin ?? it.ticker}</span>
                  {" · "}
                  {R.venues} {uniqueVenues(it.venues, it.venue_mic).map((v) => venueLabel[v] ?? v).join(", ")}
                  {it.first_trade_date ? ` · ${fmt(R.since, { date: formatIsoDate(it.first_trade_date) })}` : ""}
                </p>
                {it.pea_eligible && it.pea_verified_at && (
                  <span className="w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">{R.peaBadge}</span>
                )}
                <div className="flex flex-wrap gap-2">
                  <Link href={referenceHref(it.id)} className="btn">{R.openIdentity}</Link>
                  <a href={link.href} target="_blank" rel="noopener noreferrer" className="btn-secondary" title={R.linkHint}>
                    {siteLabel[link.site]} ↗
                  </a>
                  {journalable &&
                    (canJournal ? (
                      <form action={addReferenceToJournal}>
                        <input type="hidden" name="id" value={it.id} />
                        <input type="hidden" name="back" value={back} />
                        <button type="submit" className="btn-aurore">
                          {R.addToJournal}
                        </button>
                      </form>
                    ) : (
                      <Link href={upgradePath("journal", back)} className="btn-ghost">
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
        <nav className="flex flex-wrap items-center justify-between gap-3 text-sm" aria-label={fmt(R.page, { page: f.page, count: pageCount })}>
          {f.page > 1 ? <Link href={hrefFor(f, { page: f.page - 1 })}>{R.prev}</Link> : <span />}
          <span className="text-slate-500">{fmt(R.page, { page: f.page, count: pageCount })}</span>
          {f.page < pageCount ? <Link href={hrefFor(f, { page: f.page + 1 })}>{R.next}</Link> : <span />}
        </nav>
      )}

      {dataAsOf && <p className="text-xs text-slate-500">{fmt(isEu ? R.sourceEu : f.market === "us" ? R.sourceUs : R.sourceBrvm, { date: formatIsoDate(dataAsOf) })}</p>}
    </div>
  );
}
