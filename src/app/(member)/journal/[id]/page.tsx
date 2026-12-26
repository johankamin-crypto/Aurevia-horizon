import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireJournalRead } from "@/lib/auth/session";
import { getJournalEntry, getPublishedAssetOptions, listJournalReviews } from "@/lib/journal/queries";
import { formatMoney } from "@/lib/domain/money";
import { currentPeriodMonth, formatPeriodMonth } from "@/lib/domain/dates";
import { fmt } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import type { AssetOptionRow } from "@/lib/db/types";
import { DemoBadge } from "@/components/data-value";
import { ReportAnomalyForm } from "@/components/report-anomaly-form";
import { updateJournalEntry, deleteJournalReview } from "../actions";
import { JournalEntryForm } from "../entry-form";
import { ReviewForm } from "./review-form";
import { DeleteEntryForm } from "./delete-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.journal.detail.metaTitle };
}

export default async function JournalEntryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ cursor?: string; created?: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { profile, readOnly } = await requireJournalRead(`/journal/${id}`);
  const sp = await searchParams;
  const { t, locale } = await getI18n();
  const D = t.journal.detail;

  const entry = await getJournalEntry(id);
  if (!entry) notFound(); // inexistante OU appartenant à un autre membre (RLS)

  const [assets, { reviews, nextCursor, hasPrevious }] = await Promise.all([
    readOnly ? Promise.resolve([] as AssetOptionRow[]) : getPublishedAssetOptions(entry.asset_id),
    listJournalReviews(id, sp.cursor),
  ]);

  // Si l'actif a été retiré du catalogue, il reste sélectionnable pour CETTE ligne
  const options: AssetOptionRow[] = assets.some((a) => a.id === entry.asset_id)
    ? assets
    : [
        {
          id: entry.asset_id,
          name: fmt(D.withdrawn, { name: entry.assets?.name ?? D.assetFallback }),
          ticker: entry.assets?.ticker ?? null,
          asset_class: "equity",
          market: entry.assets?.market ?? "EU",
          currency: entry.monthly_currency,
          pea_eligible: entry.account_wrapper === "pea",
          data_as_of: null,
          is_demo: entry.assets?.is_demo ?? false,
        },
        ...assets,
      ];

  return (
    <div className="space-y-6">
      <Link href="/journal" className="text-sm text-slate-500 hover:text-ink">
        {t.journal.form.back}
      </Link>

      {readOnly && (
        <p role="note" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {t.dashboard.readOnly}{" "}
          <Link href={`/upgrade?feature=journal&next=${encodeURIComponent(`/journal/${entry.id}`)}`} className="font-semibold underline">
            {t.dashboard.reactivate}
          </Link>
        </p>
      )}

      {sp.created && (
        <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {D.created}
        </p>
      )}

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold">
            {entry.assets?.name ?? t.journal.list.unavailableAsset} <DemoBadge show={Boolean(entry.assets?.is_demo)} />
          </h1>
          <p className="text-sm text-ink-soft">
            {t.labels.wrapper[entry.account_wrapper]} · {t.labels.horizon[entry.horizon]} ·{" "}
            {fmt(D.summary, { amount: formatMoney(entry.monthly_amount, entry.monthly_currency, locale), day: entry.investment_day_of_month })}
          </p>
        </div>
        {entry.assets && (
          <Link href={`/assets/${entry.asset_id}`} className="btn-secondary">
            {D.viewAsset}
          </Link>
        )}
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        {!readOnly && (
          <section className="card" aria-labelledby="edit-title">
            <h2 id="edit-title" className="mb-4 font-semibold">
              {D.edit}
            </h2>
            <JournalEntryForm
              action={updateJournalEntry.bind(null, entry.id)}
              assets={options}
              entry={entry}
              timezone={profile.timezone}
              submitLabel={D.save}
            />
          </section>
        )}

        <section className="space-y-6">
          {!readOnly && (
            <div className="card" aria-labelledby="review-title">
              <h2 id="review-title" className="mb-4 font-semibold">
                {D.review}
              </h2>
              <ReviewForm entryId={entry.id} defaultPeriod={currentPeriodMonth(profile.timezone)} defaultCurrency={entry.monthly_currency} />
            </div>
          )}

          <div className="card">
            <h2 className="mb-3 font-semibold">{D.history}</h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500">{D.noReviews}</p>
            ) : (
              <ol className="space-y-4">
                {reviews.map((r) => (
                  <li key={r.id} className="border-l-2 border-gold pl-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold capitalize">{formatPeriodMonth(r.period_month, locale)}</p>
                      {/* Suppression volontaire : toujours permise, même en lecture seule (voir guard("delete")) */}
                      <form action={deleteJournalReview.bind(null, r.id, entry.id)}>
                        <button type="submit" className="text-xs text-slate-400 hover:text-red-700">
                          {D.delete}
                        </button>
                      </form>
                    </div>
                    <p className="mt-1 whitespace-pre-line text-sm">{r.note}</p>
                    {r.decision_summary && <p className="mt-1 text-sm text-ink-soft">{fmt(D.decision, { text: r.decision_summary })}</p>}
                    <p className="mt-1 text-xs text-slate-500">
                      {fmt(D.allocated, { amount: formatMoney(r.allocated_amount_note, r.allocated_currency, locale) })}
                    </p>
                  </li>
                ))}
              </ol>
            )}
            {(nextCursor || hasPrevious) && (
              <nav className="mt-4 flex justify-between text-sm">
                {hasPrevious ? (
                  <Link href={`/journal/${entry.id}`} className="btn-secondary">
                    {D.newer}
                  </Link>
                ) : (
                  <span />
                )}
                {nextCursor && (
                  <Link href={`/journal/${entry.id}?cursor=${nextCursor}`} className="btn-secondary">
                    {D.older}
                  </Link>
                )}
              </nav>
            )}
          </div>

          <details className="card">
            <summary className="cursor-pointer text-sm font-medium">{D.report}</summary>
            <div className="mt-4">
              <ReportAnomalyForm targetType="asset" targetId={entry.asset_id} />
            </div>
          </details>

          <details className="card">
            <summary className="cursor-pointer text-sm font-medium text-red-700">{D.deleteLine}</summary>
            <div className="mt-4">
              <DeleteEntryForm entryId={entry.id} />
            </div>
          </details>
        </section>
      </div>
    </div>
  );
}
