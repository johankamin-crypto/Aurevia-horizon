import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { getPublishedAsset } from "@/lib/assets/queries";
import { getReferenceForAsset } from "@/lib/reference/queries";
import { referenceHref } from "@/lib/reference/identity";
import { requireUser } from "@/lib/auth/session";
import { canUseFeature, upgradePath } from "@/lib/auth/entitlements";
import { LockedFeature } from "@/components/upgrade-cta";
import { readHoldings, readMetrics, readOverlaps, readRisks } from "@/lib/assets/content";
import { dedupeHoldings } from "@/lib/assets/holding-identity";
import type { DataStatus } from "@/lib/domain/enums";
import { fmt } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { formatMoney, formatPct, indicativeEurFromXof, toFiniteNumber } from "@/lib/domain/money";
import { formatIsoDate } from "@/lib/domain/dates";
import { DemoBadge } from "@/components/data-value";
import { EligibilityBadges, FreshnessLabel, LifecycleBadge, LiquidityBadge } from "@/components/asset-badges";
import { CopyIsinButton } from "./asset-actions";
import { ReportAnomalyDialog } from "@/components/report-anomaly-dialog";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.assets.detail.metaTitle };
}

/** Le contenu éditorial saisi en base (thèse, risques, métriques, notes) est rédigé en français. */
const CONTENT_LOCALE = "fr" as const;

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-slate-100 py-2 last:border-0">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="text-right text-sm">{children}</dd>
    </div>
  );
}

function safeSource(url: string | null): { href: string; host: string } | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" ? { href: u.toString(), host: u.hostname } : null;
  } catch {
    return null;
  }
}

export default async function AssetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { profile } = await requireUser(`/assets/${id}`);
  // Niveau 2 (dossier complet), Journal et overlap : offre payante — vérifié ici ET en base (RLS)
  const canDossier = canUseFeature(profile, "asset_dossier");
  const canJournal = canUseFeature(profile, "journal");
  const canOverlap = canUseFeature(profile, "overlap");
  const asset = await getPublishedAsset(id, canDossier ? "full" : "summary");
  if (!asset) notFound(); // inexistante, brouillon, en relecture ou archivée
  // Ligne minimale du référentiel (aucun dossier rédigé) : on renvoie vers le référentiel
  if (asset.origin === "reference") {
    const ref = await getReferenceForAsset(asset);
    if (ref) redirect(referenceHref(ref.id));
    // Delisted/inactive reference: preserve the existing journal link without pretending a detailed file exists.
    const market = asset.market === "US" ? "m=us&" : asset.market === "BRVM" ? "m=brvm&" : "";
    redirect(`/assets/etf?${market}q=${encodeURIComponent(asset.isin ?? asset.ticker ?? asset.name)}`);
  }

  const d = asset.asset_details;
  const risks = readRisks(d?.risks_json);
  const metrics = readMetrics(d?.key_metrics_json);
  const { items: holdings, duplicateCount } = dedupeHoldings(readHoldings(d?.top_holdings_json));
  const overlaps = readOverlaps(d?.overlap_benchmarks_json);
  const source = safeSource(asset.source_url);
  const isEtf = asset.asset_class === "etf_pea";
  const isBrvm = asset.asset_class === "brvm";
  const lowLiquidity = asset.liquidity_tier === "low" || asset.liquidity_tier === "medium";
  const gross = toFiniteNumber(d?.dividend_yield_gross_pct);
  const net = toFiniteNumber(d?.dividend_yield_net_est_pct);
  const { t, locale } = await getI18n();
  const D = t.assets.detail;
  const PENDING = <span className="text-sm italic text-slate-500">{D.pending}</span>;
  const show = (value: string | null | undefined): React.ReactNode => (value && value !== "—" ? value : PENDING);
  const pct = (v: unknown) => formatPct(v, locale);
  const StatusPill = ({ status }: { status: DataStatus }) => {
    const color = status === "verified" ? "bg-emerald-50 text-emerald-800" : status === "estimated" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600";
    return <span className={`badge ${color}`}>{D.dataStatus[status]}</span>;
  };
  // Repli de langue : contenu éditorial affiché tel quel (jamais vide) avec la mention de sa langue
  const contentNotice =
    locale !== CONTENT_LOCALE ? (
      <p role="note" className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
        {fmt(t.common.contentLanguage.notice, { language: t.common.contentLanguage.names[CONTENT_LOCALE] })}
      </p>
    ) : null;

  return (
    <div className="space-y-6">
      <Link href="/assets" className="text-sm text-slate-500 hover:text-ink">
        {D.back}
      </Link>

      {/* ------------------------------------------------ NIVEAU 1 : synthèse 30 secondes */}
      <section className="card space-y-4" aria-labelledby="summary-title">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 id="summary-title" className="text-2xl font-semibold">
              {asset.name}
            </h1>
            <p className="text-sm text-ink-soft">
              {t.labels.assetClass[asset.asset_class]} · {t.labels.market[asset.market]}
            </p>
          </div>
          <div className="flex flex-wrap gap-1">
            <EligibilityBadges peaEligible={asset.pea_eligible} market={asset.market} />
            <DemoBadge show={asset.is_demo} />
          </div>
        </div>

        <dl>
          <Row label={D.isin}>{asset.isin ? <code>{asset.isin}</code> : PENDING}</Row>
          <Row label={D.ticker}>{asset.ticker ?? "—"}</Row>
          <Row label={D.currency}>{asset.currency}</Row>
          <Row label={D.status}>
            <LifecycleBadge status={asset.lifecycle_status} />
          </Row>
          <Row label={D.eligibility}>
            {asset.pea_eligible || asset.market === "BRVM" ? (
              <span className="flex justify-end gap-1">
                <EligibilityBadges peaEligible={asset.pea_eligible} market={asset.market} />
              </span>
            ) : (
              D.neither
            )}
          </Row>
          <Row label={D.liquidity}>
            <LiquidityBadge tier={asset.liquidity_tier} />
          </Row>
          <Row label={D.freshness}>
            <FreshnessLabel asOf={asset.data_as_of} />
          </Row>
          <Row label={D.source}>
            {source ? (
              <a href={source.href} target="_blank" rel="noopener noreferrer nofollow" className="text-gold underline">
                {source.host} ↗
              </a>
            ) : (
              PENDING
            )}
          </Row>
        </dl>

        {lowLiquidity && (
          <p role="note" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <strong>{fmt(D.liquidityNoteStrong, { level: t.labels.liquidity[asset.liquidity_tier!].toLowerCase() })}</strong> {D.liquidityNote}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Link href={canJournal ? `/journal/new?asset=${asset.id}` : upgradePath("journal", `/journal/new?asset=${asset.id}`)} className="btn">
            {D.addToJournal}
          </Link>
          {asset.isin && <CopyIsinButton isin={asset.isin} />}
          {isEtf && (
            <Link href={canOverlap ? `/overlap?ids=${asset.id}` : upgradePath("overlap", `/overlap?ids=${asset.id}`)} className="btn-secondary">
              {D.compareOverlap}
            </Link>
          )}
          <ReportAnomalyDialog targetType="asset" targetId={asset.id} />
        </div>
      </section>

      {/* ------------------------------------------------ NIVEAU 2 : dossier complet */}
      {!canDossier ? (
        <LockedFeature feature="asset_dossier" next={`/assets/${asset.id}`} />
      ) : (
      <details className="card group" open={false}>
        <summary className="cursor-pointer list-none font-semibold">
          <span className="group-open:hidden">▸</span>
          <span className="hidden group-open:inline">▾</span> {D.dossier}
        </summary>

        <div className="mt-4 space-y-6">
          {contentNotice}
          {isEtf && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{D.etfTitle}</h2>
              <dl>
                <Row label={D.ter}>{show(pct(d?.ter_pct))}</Row>
                <Row label={D.replication}>{d?.replication_type ? t.labels.replication[d.replication_type] : PENDING}</Row>
                <Row label={D.distributionPolicy}>{d?.distribution_policy ? t.labels.distribution[d.distribution_policy] : PENDING}</Row>
              </dl>

              <h3 className="pt-2 text-sm font-semibold">
                {D.holdings} {d?.top_holdings_as_of && <span className="font-normal text-slate-500">{fmt(D.asOf, { date: formatIsoDate(d.top_holdings_as_of) })}</span>}
              </h3>
              {duplicateCount > 0 && <p role="note" className="text-sm text-amber-900">{t.reference.duplicateData}</p>}
                {holdings.length === 0 ? (
                <p>{PENDING}</p>
              ) : (
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-slate-100">
                    {holdings.map((h) => (
                      <tr key={h.name}>
                        <td className="py-1">{h.name}</td>
                        <td className="py-1 text-right tabular-nums">{pct(h.weight_pct)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              <h3 className="pt-2 text-sm font-semibold">{D.overlapBenchmark}</h3>
              {overlaps.length === 0 ? (
                <p>{PENDING}</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {overlaps.map((o) => (
                    <li key={`${o.benchmark}-${o.as_of}`} className="flex justify-between gap-2">
                      <span>{o.benchmark}</span>
                      <span className="tabular-nums">
                        {pct(o.overlap_pct)} <span className="text-xs text-slate-500">{fmt(D.asOf, { date: formatIsoDate(o.as_of) })}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {isBrvm && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{D.brvmTitle}</h2>
              <dl>
                <Row label={D.price}>
                  {d?.last_price ? (
                    <span>
                      {formatMoney(d.last_price, "XOF", locale)}{" "}
                      <span className="text-xs text-slate-500">{fmt(D.asOf, { date: formatIsoDate(d.last_price_as_of) })}</span>
                      <br />
                      <span className="text-xs text-slate-500">{fmt(D.priceEur, { amount: indicativeEurFromXof(d.last_price, locale) })}</span>
                    </span>
                  ) : (
                    PENDING
                  )}
                </Row>
                <Row label={D.grossYield}>{show(pct(gross))}</Row>
                <Row label={D.netYield}>
                  {net === null ? (
                    PENDING
                  ) : (
                    <span>
                      {pct(net)} <span className="badge ml-1 bg-amber-50 text-amber-800">{D.estimate}</span>
                    </span>
                  )}
                </Row>
              </dl>
              {d?.withholding_tax_note && (
                <p lang={CONTENT_LOCALE} className="text-xs text-slate-500">
                  {d.withholding_tax_note}
                </p>
              )}
              <p role="note" className="rounded-md bg-slate-50 px-3 py-2 text-sm text-ink-soft">
                {D.brvmNote1} <strong>T+2</strong> {D.brvmNote2}
              </p>
            </section>
          )}

          {!isEtf && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{D.thesis}</h2>
              <p lang={d?.thesis_summary ? CONTENT_LOCALE : undefined} className="whitespace-pre-line text-sm">
                {d?.thesis_summary ?? PENDING}
              </p>

              <h3 className="pt-2 text-sm font-semibold">{D.metrics}</h3>
              {metrics.length === 0 ? (
                <p>{PENDING}</p>
              ) : (
                <table lang={CONTENT_LOCALE} className="w-full text-sm">
                  <tbody className="divide-y divide-slate-100">
                    {metrics.map((m) => (
                      <tr key={m.label}>
                        <td className="py-1 pr-2">{m.label}</td>
                        <td className="py-1 text-right tabular-nums">
                          {m.value ? `${m.value}${m.unit ? ` ${m.unit}` : ""}` : "—"}
                          {m.as_of && <span className="block text-xs text-slate-500">{fmt(D.asOf, { date: formatIsoDate(m.as_of) })}</span>}
                        </td>
                        <td className="py-1 pl-2 text-right">
                          <StatusPill status={m.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              <h3 className="pt-2 text-sm font-semibold">{D.invalidation}</h3>
              {d?.invalidation_rule ? (
                <p lang={CONTENT_LOCALE} className="text-sm">
                  {d.invalidation_rule} <StatusPill status={d.invalidation_status} />
                </p>
              ) : (
                <p>{PENDING}</p>
              )}
            </section>
          )}

          <section className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{D.risks}</h2>
            {risks.length === 0 ? (
              <p>{PENDING}</p>
            ) : (
              <ul lang={CONTENT_LOCALE} className="list-disc space-y-1 pl-5 text-sm">
                {risks.map((r) => (
                  <li key={r.title}>
                    <strong>{r.title}</strong>
                    {r.detail && <> — {r.detail}</>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <p className="text-xs text-slate-500">{D.footer}</p>
        </div>
      </details>
      )}
    </div>
  );
}
