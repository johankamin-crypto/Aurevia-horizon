import type { Metadata } from "next";
import Link from "next/link";
import { requireJournalRead } from "@/lib/auth/session";
import { getJournalTotals, listJournalEntries } from "@/lib/journal/queries";
import { formatMoney, indicativeXofFromEur } from "@/lib/domain/money";
import { ACCOUNT_WRAPPERS, CURRENCIES, HORIZONS } from "@/lib/domain/enums";
import { fmt } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { hasLineFilters, journalExtraParams, parseJournalFilters } from "@/lib/journal/filters";
import { getMyJournalEtfIds } from "@/lib/overlap/service";
import { formatIsoDate, nextInvestmentDate } from "@/lib/domain/dates";
import { CursorPagination } from "@/components/pagination";
import { DemoBadge } from "@/components/data-value";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.journal.list.metaTitle };
}

function FilterSelect({ name, label, value, options }: { name: string; label: string; value: string; options: Array<[string, string]> }) {
  return (
    <div>
      <label htmlFor={`jf-${name}`} className="label">
        {label}
      </label>
      <select id={`jf-${name}`} name={name} defaultValue={value} className="field">
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
}

export default async function JournalPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { profile, readOnly } = await requireJournalRead("/journal");
  const sp = await searchParams;
  const { t, locale } = await getI18n();
  const J = t.journal.list;
  const filters = parseJournalFilters(sp);
  const cursor = typeof sp.cursor === "string" ? sp.cursor : undefined;
  const filtered = hasLineFilters(filters);

  const [totals, { entries, nextCursor, hasPrevious }, etfIds] = await Promise.all([
    getJournalTotals(filters),
    listJournalEntries(cursor, filters),
    getMyJournalEtfIds(profile.id),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{J.title}</h1>
          <p className="text-sm text-ink-soft">{fmt(J.intro, { tz: profile.timezone })}</p>
        </div>
        {!readOnly && (
          <Link href="/journal/new" className="btn">
            {J.newLine}
          </Link>
        )}
      </div>

      {readOnly && (
        <p role="note" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {t.dashboard.readOnly}{" "}
          <Link href="/upgrade?feature=journal&next=%2Fjournal" className="font-semibold underline">
            {t.dashboard.reactivate}
          </Link>
        </p>
      )}

      {sp.welcome === "direct" && (
        <p role="status" className="rounded-md bg-sky-50 px-3 py-2 text-sm text-sky-900">
          {J.welcomeDirect1}{" "}
          <Link href="/learn" className="font-semibold underline">
            {J.welcomeCourses}
          </Link>{" "}
          {J.welcomeDirect2}{" "}
          <Link href="/glossaire" className="font-semibold underline">
            {J.welcomeGlossary}
          </Link>{" "}
          {J.welcomeDirect3}
        </p>
      )}

      {sp.deleted && (
        <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {J.deleted}
        </p>
      )}

      <section aria-labelledby="totals-title">
        <h2 id="totals-title" className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          {filtered ? J.totalsTitleFiltered : J.totalsTitle}
        </h2>
        {filters.status === "archived" && <p className="mb-3 text-xs text-slate-500">{J.totalsArchivedNote}</p>}
        {totals.length === 0 ? (
          <div className="card flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-500">{filtered ? J.noActiveFiltered : J.noActive}</p>
            {!readOnly && (
              <Link href="/journal/new" className="btn-aurore">
                {J.newLine}
              </Link>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            {totals.map((tot) => (
              <div key={tot.currency} className="card">
                <p className="text-xs font-semibold text-slate-500">{tot.currency}</p>
                <p className="mt-1 text-2xl font-semibold">{formatMoney(tot.monthly_total, tot.currency, locale)}</p>
                <p className="text-xs text-slate-500">{fmt(J.perMonth, { n: tot.active_lines })}</p>
                <p className="mt-2 text-sm">
                  {formatMoney(tot.annual_total, tot.currency, locale)} <span className="text-xs text-slate-500">{J.annual}</span>
                </p>
                {tot.currency === "EUR" && (
                  <p className="mt-1 text-xs text-slate-500">{fmt(J.xofHint, { amount: indicativeXofFromEur(tot.monthly_total, locale) })}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="lines-title" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="lines-title" className="text-lg font-semibold">
            {J.myLines}
          </h2>
          {etfIds.length >= 2 && (
            <Link href="/overlap?from=journal" className="btn-secondary text-xs">
              {fmt(J.compareEtfs, { n: etfIds.length })}
            </Link>
          )}
        </div>
        <form method="get" action="/journal" className="card grid gap-3 sm:grid-cols-5">
          <FilterSelect
            name="status"
            label={J.status}
            value={filters.status}
            options={[
              ["all", J.statusAll],
              ["active", J.statusActive],
              ["archived", J.statusArchived],
            ]}
          />
          <FilterSelect
            name="wrapper"
            label={J.wrapper}
            value={filters.wrapper}
            options={[["all", J.all], ...ACCOUNT_WRAPPERS.map((w): [string, string] => [w, t.labels.wrapper[w]])]}
          />
          <FilterSelect
            name="horizon"
            label={J.horizon}
            value={filters.horizon}
            options={[["all", J.allM], ...HORIZONS.map((h): [string, string] => [h, t.labels.horizon[h]])]}
          />
          <FilterSelect
            name="currency"
            label={J.currency}
            value={filters.currency}
            options={[["all", J.all], ...CURRENCIES.map((c): [string, string] => [c, c])]}
          />
          <div className="flex items-end gap-2">
            <button type="submit" className="btn w-full">
              {J.filter}
            </button>
            <Link href="/journal" className="btn-secondary" aria-label={J.reset}>
              ×
            </Link>
          </div>
        </form>

        {entries.length === 0 ? (
          <p className="card text-sm text-slate-500">{J.noLines}</p>
        ) : (
          <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {entries.map((e) => (
              <li key={e.id}>
                <Link href={`/journal/${e.id}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 truncate font-medium">
                      {e.assets?.name ?? J.unavailableAsset}
                      <DemoBadge show={Boolean(e.assets?.is_demo)} />
                      {!e.is_active && <span className="badge bg-slate-100 text-slate-600">{J.archived}</span>}
                    </p>
                    <p className="text-xs text-slate-500">
                      {t.labels.wrapper[e.account_wrapper]} · {t.labels.horizon[e.horizon]} · {fmt(J.dayOfMonth, { day: e.investment_day_of_month })}
                      {e.is_active && (
                        <> · {fmt(J.next, { date: formatIsoDate(nextInvestmentDate(e.investment_day_of_month, profile.timezone), locale) })}</>
                      )}
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums">{formatMoney(e.monthly_amount, e.monthly_currency, locale)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <CursorPagination basePath="/journal" nextCursor={nextCursor} hasPrevious={hasPrevious} extraParams={journalExtraParams(filters)} />
      </section>
    </div>
  );
}
