import type { Metadata } from "next";
import Link from "next/link";
import { requireFeature } from "@/lib/auth/session";
import { compareEtfs, getMyJournalEtfIds, getOverlapEtfOptions } from "@/lib/overlap/service";
import { OVERLAP_LIMITS, parseSelection, type OverlapStatus, type PairResult } from "@/lib/overlap/compute";
import { formatIsoDate } from "@/lib/domain/dates";
import { formatPct } from "@/lib/domain/money";
import { DemoBadge } from "@/components/data-value";
import { ReportAnomalyDialog } from "@/components/report-anomaly-dialog";
import { fmt } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { translatePhrase } from "@/lib/i18n/phrases";
import { sanitizeReferenceQuery } from "@/lib/reference/identity";
import { rateLimit } from "@/lib/connectors/rate-limit";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.assets.overlap.title };
}

const STATUS_CLS: Record<OverlapStatus, string> = {
  available: "bg-emerald-50 text-emerald-800",
  partial: "bg-amber-50 text-amber-900",
  unavailable: "bg-slate-100 text-slate-600",
};

export default async function OverlapPage({ searchParams }: { searchParams: Promise<{ ids?: string | string[]; from?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const nextParams = new URLSearchParams();
  for (const id of ([] as string[]).concat(sp.ids ?? []).slice(0, 6)) nextParams.append("ids", id);
  if (sp.from === "journal") nextParams.set("from", "journal");
  const { profile } = await requireFeature("overlap", nextParams.size ? `/overlap?${nextParams}` : "/overlap");

  const journalIds = await getMyJournalEtfIds(profile.id);
  const selection = parseSelection(sp.from === "journal" ? journalIds : sp.ids);
  const parsedQ = sanitizeReferenceQuery(sp.q);
  const searchLimited = Boolean(parsedQ) && !(await rateLimit("search", profile.id)).allowed;
  const q = searchLimited ? null : parsedQ;
  const page = Math.max(1, Math.min(10_000, Number.parseInt(sp.page ?? "1", 10) || 1));
  const { items: options, pageCount } = await getOverlapEtfOptions({ q, page, selectedIds: selection.ids });
  const comparison = selection.ids.length >= OVERLAP_LIMITS.minEtfs ? await compareEtfs(selection.ids) : null;
  const result = comparison?.result ?? null;
  const name = (id: string) => comparison?.names[id] ?? options.find((o) => o.id === id)?.name ?? "ETF";
  const selected = new Set(selection.ids);
  const { t, locale } = await getI18n();
  const O = t.assets.overlap;
  const STATUS_LABEL: Record<OverlapStatus, string> = { available: O.statusAvailable, partial: O.statusPartial, unavailable: O.statusUnavailable };
  const StatusBadge = ({ status }: { status: OverlapStatus }) => <span className={`badge ${STATUS_CLS[status]}`}>{STATUS_LABEL[status]}</span>;
  const pct = (v: unknown) => formatPct(v, locale);
  const OverlapValue = ({ pair }: { pair: PairResult }) =>
    pair.overlapPct === null ? (
      <span className="text-slate-400">—</span>
    ) : (
      <span className="font-semibold tabular-nums">
        {pair.isLowerBound ? "≥ " : ""}
        {pct(pair.overlapPct)}
      </span>
    );
  // Diagnostics produits par compute.ts (en français) : traduits à l'affichage
  const reasons = (list: string[]) => list.map((r) => translatePhrase(r, locale)).join(" · ");

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">{O.title}</h1>
        <p className="text-sm text-ink-soft">{fmt(O.intro, { min: OVERLAP_LIMITS.minEtfs, max: OVERLAP_LIMITS.maxEtfs })}</p>
      </div>

      {/* --------------------------------------------------------- sélection */}
      <form method="get" action="/overlap" className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">{O.choose}</h2>
          {journalIds.length >= 2 && (
            <Link href="/overlap?from=journal" className="btn-secondary text-xs">
              {fmt(O.fromJournal, { n: journalIds.length })}
            </Link>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <label htmlFor="overlap-search" className="label w-full">{t.reference.searchOverlap}</label>
          <input id="overlap-search" type="search" name="q" maxLength={80} defaultValue={q ?? ""} className="field flex-1" />
          <button type="submit" className="btn-secondary" name="page" value="1">{t.reference.submit}</button>
        </div>
        {searchLimited && <p role="alert" className="text-sm text-amber-900">{t.reference.rateLimited}</p>}
        {options.length === 0 ? (
          <p className="text-sm text-slate-500">{O.noEtf}</p>
        ) : (
          <fieldset className="max-h-72 space-y-1 overflow-y-auto rounded-md border border-slate-200 p-2">
            <legend className="sr-only">{O.catalogEtfs}</legend>
            {options.map((o) => (
              <label key={o.id} className="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-slate-50">
                <input type="checkbox" name="ids" value={o.id} defaultChecked={selected.has(o.id)} className="h-4 w-4" />
                <span className="flex-1">
                  {o.name} {o.ticker && <span className="text-xs text-slate-500">({o.ticker})</span>} <DemoBadge show={o.is_demo} />
                  {o.pea_eligible && <span className="badge ml-1 bg-blue-50 text-blue-800">PEA</span>}
                  {journalIds.includes(o.id) && <span className="badge ml-1 bg-gold-soft text-ink">{O.journalBadge}</span>}
                </span>
                <span className="text-xs text-slate-500">
                  {o.holdings_count ? fmt(O.positions, { n: o.holdings_count, date: formatIsoDate(o.holdings_as_of) }) : O.compositionPending}
                </span>
              </label>
            ))}
          </fieldset>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" className="btn" name="page" value={page}>{O.compare}</button>
          {page > 1 && <button type="submit" className="btn-secondary" name="page" value={page - 1}>{t.reference.prev}</button>}
          <span className="text-xs text-slate-500">{fmt(t.reference.page, { page, count: pageCount })}</span>
          {page < pageCount && <button type="submit" className="btn-secondary" name="page" value={page + 1}>{t.reference.next}</button>}
        </div>
        {selection.tooMany && (
          <p role="alert" className="text-sm text-amber-800">
            {fmt(O.tooMany, { max: OVERLAP_LIMITS.maxEtfs })}
          </p>
        )}
        {selection.ids.length === 1 && <p className="text-sm text-slate-500">{O.selectSecond}</p>}
      </form>

      {comparison && comparison.missing.length > 0 && (
        <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {fmt(O.missing, { n: comparison.missing.length })}
        </p>
      )}

      {/* --------------------------------------------------------- résultats */}
      {result && (
        <section className="space-y-6" aria-labelledby="results-title">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="results-title" className="text-lg font-semibold">
              {O.result}
            </h2>
            <StatusBadge status={result.status} />
          </div>
          <p className="text-sm text-ink-soft">
            {O.asOfDates}{" "}
            {result.asOfRange.min
              ? result.asOfRange.min === result.asOfRange.max
                ? formatIsoDate(result.asOfRange.min)
                : fmt(O.fromTo, { from: formatIsoDate(result.asOfRange.min), to: formatIsoDate(result.asOfRange.max) })
              : O.pendingLower}
            .
          </p>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">{O.colEtf}</th>
                  <th className="px-3 py-2">{O.colAsOf}</th>
                  <th className="px-3 py-2 text-right">{O.colCoverage}</th>
                  <th className="px-3 py-2">{O.colStatus}</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.etfs.map((e) => (
                  <tr key={e.assetId} className="align-top">
                    <td className="px-3 py-2">
                      <Link href={`/assets/${e.assetId}`} className="underline">
                        {e.name}
                      </Link>{" "}
                      <DemoBadge show={e.isDemo} />
                      {e.reasons.length > 0 && <p className="mt-1 text-xs text-slate-500">{reasons(e.reasons)}</p>}
                    </td>
                    <td className="px-3 py-2">{e.asOf ? formatIsoDate(e.asOf) : <span className="italic text-slate-500">{t.assets.detail.pending}</span>}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {e.coveragePct === null ? "—" : fmt(O.coverage, { pct: pct(e.coveragePct), n: e.holdingsCount })}
                    </td>
                    <td className="px-3 py-2">
                      <StatusBadge status={e.status} />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <ReportAnomalyDialog
                        targetType="asset"
                        targetId={e.assetId}
                        label={O.report}
                        defaultDescription={fmt(O.reportDescription, { date: e.asOf ?? "—" })}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold">{O.pairs}</h3>
            {result.pairs.map((p) => (
              <details key={`${p.a}-${p.b}`} className="card">
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                  <span className="text-sm">
                    {name(p.a)} <span className="text-slate-400">×</span> {name(p.b)}
                  </span>
                  <span className="flex items-center gap-2">
                    <OverlapValue pair={p} />
                    <StatusBadge status={p.status} />
                  </span>
                </summary>
                <div className="mt-3 space-y-2 text-sm">
                  {p.reasons.length > 0 && <p className="text-xs text-amber-800">{reasons(p.reasons)}</p>}
                  {p.overlapPct === null ? (
                    <p className="italic text-slate-500">{O.impossible}</p>
                  ) : p.common.length === 0 ? (
                    <p className="text-slate-500">{O.noCommon}</p>
                  ) : (
                    <table className="w-full">
                      <thead className="text-xs text-slate-500">
                        <tr>
                          <th className="py-1 text-left">{fmt(O.commonPosition, { n: p.commonCount })}</th>
                          <th className="py-1 text-right">{O.weightA}</th>
                          <th className="py-1 text-right">{O.weightB}</th>
                          <th className="py-1 text-right">{O.commonShare}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 tabular-nums">
                        {p.common.slice(0, 50).map((c) => (
                          <tr key={c.name}>
                            <td className="py-1">{c.name}</td>
                            <td className="py-1 text-right">{pct(c.weights[0])}</td>
                            <td className="py-1 text-right">{pct(c.weights[1])}</td>
                            <td className="py-1 text-right">{pct(c.overlapPct)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </details>
            ))}
          </div>

          {result.commonToAll && (
            <div className="card space-y-2">
              <h3 className="font-semibold">{fmt(O.inAll, { n: result.etfs.length })}</h3>
              {result.commonToAll.length === 0 ? (
                <p className="text-sm text-slate-500">{O.noneInAll}</p>
              ) : (
                <ul className="text-sm">
                  {result.commonToAll.slice(0, 30).map((c) => (
                    <li key={c.name} className="flex justify-between border-b border-slate-100 py-1">
                      <span>{c.name}</span>
                      <span className="tabular-nums">{c.overlapPct === null ? "—" : fmt(O.min, { pct: pct(c.overlapPct) })}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div role="note" className="space-y-1 rounded-md border border-gold/30 bg-gold-soft px-3 py-2 text-xs text-ink-soft">
            <p>
              <strong>{O.methodStrong}</strong> {O.method}
            </p>
            <p>
              <strong>{O.limitsStrong}</strong> {O.limits}
            </p>
            <p>{O.descriptive}</p>
          </div>
        </section>
      )}
    </div>
  );
}
