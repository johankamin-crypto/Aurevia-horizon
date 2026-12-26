import type { Metadata } from "next";
import Link from "next/link";
import { getCatalogPage } from "@/lib/assets/queries";
import { getActiveReferenceCount } from "@/lib/reference/queries";
import {
  CLASS_FILTERS,
  DISTRIBUTION_FILTERS,
  FRESHNESS_FILTERS,
  HORIZON_FILTERS,
  LIQUIDITY_FILTERS,
  MARKET_FILTERS,
  REPLICATION_FILTERS,
  catalogQuery,
  hasActiveFilters,
  parseCatalogFilters,
  stripAdvancedFilters,
} from "@/lib/assets/catalog-filters";
import { requireUser } from "@/lib/auth/session";
import { canUseFeature, upgradePath } from "@/lib/auth/entitlements";
import { rateLimit } from "@/lib/connectors/rate-limit";
import { fmt, INTL_TAG } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { DemoBadge } from "@/components/data-value";
import { EligibilityBadges, FreshnessLabel, LifecycleBadge, LiquidityBadge } from "@/components/asset-badges";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.assets.catalog.title };
}

function Select({ name, label, value, options, allLabel }: { name: string; label: string; value: string; options: Array<[string, string]>; allLabel: string }) {
  return (
    <div>
      <label htmlFor={`f-${name}`} className="label">
        {label}
      </label>
      <select id={`f-${name}`} name={name} defaultValue={value} className="field">
        <option value="all">{allLabel}</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
}

export default async function CatalogPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { userId, profile } = await requireUser("/assets");
  const canAdvanced = canUseFeature(profile, "catalog_advanced");
  const parsed = parseCatalogFilters(await searchParams);
  // Plan gratuit : les filtres avancés sont ignorés CÔTÉ SERVEUR (pas seulement masqués)
  const { filters: allowed, stripped: advancedIgnored } = canAdvanced ? { filters: parsed, stripped: false } : stripAdvancedFilters(parsed);
  let filters = allowed;
  let searchLimited = false;
  // La recherche texte n'est pas mise en cache : débit limité par membre
  if (filters.q && !(await rateLimit("search", userId)).allowed) {
    searchLimited = true;
    filters = { ...filters, q: null };
  }
  const [{ items, total, page, pageCount }, referenceCount] = await Promise.all([getCatalogPage(filters), getActiveReferenceCount()]);
  const { t, locale } = await getI18n();
  const C = t.assets.catalog;
  const L = t.labels;
  const freshLabels = { "30d": C.fresh30, "90d": C.fresh90, stale: C.freshStale, pending: C.freshPending } as const;
  const marketKey = { euronext: "EU", us: "US", brvm: "BRVM" } as const;
  const classKey = { etf: "etf_pea", equity: "equity", brvm_equity: "brvm" } as const;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{C.title}</h1>
        <p className="text-sm text-ink-soft">{C.intro}</p>
      </div>

      <Link href="/assets/etf" className="card flex items-center justify-between gap-3 text-ink">
        <span className="flex flex-col gap-1">
          <span className="font-semibold">{t.reference.catalogLink}</span>
          <span className="text-sm text-ink-soft">{fmt(t.reference.allIdentities, { n: referenceCount.toLocaleString(INTL_TAG[locale]) })}</span>
          <span className="text-sm text-ink-soft">{t.reference.catalogLinkHint}</span>
        </span>
        <span aria-hidden="true" className="text-xl text-gold">→</span>
      </Link>

      <form method="get" action="/assets" className="card grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {canAdvanced && (
          <div className="sm:col-span-3 lg:col-span-4">
            <label htmlFor="f-q" className="label">
              {C.search}
            </label>
            <input id="f-q" name="q" type="search" maxLength={40} defaultValue={filters.q ?? ""} className="field" placeholder={C.searchPlaceholder} />
          </div>
        )}
        <Select name="market" label={C.market} allLabel={C.all} value={filters.market} options={MARKET_FILTERS.map((v) => [v, L.market[marketKey[v]]])} />
        <Select name="class" label={C.class} allLabel={C.all} value={filters.class} options={CLASS_FILTERS.map((v) => [v, L.assetClass[classKey[v]]])} />
        <Select name="pea" label={C.pea} allLabel={C.all} value={filters.pea} options={[["yes", C.peaYes], ["no", C.peaNo]]} />
        <Select name="horizon" label={C.horizon} allLabel={C.all} value={filters.horizon} options={HORIZON_FILTERS.map((v) => [v, L.horizon[v]])} />
        <Select name="liquidity" label={C.liquidity} allLabel={C.all} value={filters.liquidity} options={LIQUIDITY_FILTERS.map((v) => [v, L.liquidity[v]])} />
        {canAdvanced && (
          <>
            <Select name="replication" label={C.replication} allLabel={C.all} value={filters.replication} options={REPLICATION_FILTERS.map((v) => [v, L.replication[v]])} />
            <Select name="distribution" label={C.distribution} allLabel={C.all} value={filters.distribution} options={DISTRIBUTION_FILTERS.map((v) => [v, L.distribution[v]])} />
            <Select name="freshness" label={C.freshness} allLabel={C.all} value={filters.freshness} options={FRESHNESS_FILTERS.map((v) => [v, freshLabels[v]])} />
          </>
        )}
        <div className="flex items-end gap-2">
          <button type="submit" className="btn w-full">
            {C.filter}
          </button>
          <Link href="/assets" className="btn-secondary" aria-label={C.reset}>
            ×
          </Link>
        </div>
      </form>

      {!canAdvanced && (
        <p role="note" className="text-sm text-ink-soft">
          {advancedIgnored ? `${C.advancedIgnored} ` : ""}
          {C.advancedPaid}{" "}
          <Link href={upgradePath("catalog_advanced", "/assets")} className="font-semibold text-gold underline">
            {C.upgrade}
          </Link>
        </p>
      )}
      {searchLimited && (
        <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {C.searchLimited}
        </p>
      )}
      <p className="text-sm text-slate-500" aria-live="polite">
        {fmt(hasActiveFilters(filters) ? C.countFiltered : C.count, { n: total.toLocaleString(INTL_TAG[locale]) })}
      </p>

      {items.length === 0 ? (
        <p className="card text-sm text-slate-500">{C.empty}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {items.map((a) => (
            <li key={a.id}>
              <Link href={`/assets/${a.id}`} className="card block h-full space-y-2 hover:border-gold">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold">{a.name}</p>
                  <span className="shrink-0 text-xs font-semibold text-slate-500">{a.currency}</span>
                </div>
                <p className="text-xs text-slate-500">
                  {[a.isin, a.ticker].filter(Boolean).join(" · ") || C.idPending} · {L.market[a.market]} · {L.assetClass[a.asset_class]}
                </p>
                <div className="flex flex-wrap gap-1">
                  <EligibilityBadges peaEligible={a.pea_eligible} market={a.market} />
                  <LiquidityBadge tier={a.liquidity_tier} />
                  {a.lifecycle_status !== "active" && <LifecycleBadge status={a.lifecycle_status} />}
                  <DemoBadge show={a.is_demo} />
                </div>
                <FreshnessLabel asOf={a.data_as_of} />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pageCount > 1 && (
        <nav className="flex items-center justify-between text-sm" aria-label={t.common.pagination.label}>
          {page > 1 ? (
            <Link className="btn-secondary" href={`/assets${catalogQuery(filters, page - 1)}`}>
              {t.common.pagination.previous}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-slate-500">
            {fmt(C.page, { page, count: pageCount })}
          </span>
          {page < pageCount ? (
            <Link className="btn-secondary" href={`/assets${catalogQuery(filters, page + 1)}`}>
              {t.common.pagination.nextPage}
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
