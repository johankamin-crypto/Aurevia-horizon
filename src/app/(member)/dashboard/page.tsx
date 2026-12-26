import { portfoliosEnabled } from "@/lib/portfolios/enabled";
import { listPortfolioSummaries } from "@/lib/portfolios/queries";
import { portfolioLabels } from "@/lib/portfolios/labels";
import { PortfolioCard } from "@/lib/portfolios/summary-cards";
import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { settle } from "@/lib/connectors/resilience";
import { captureError } from "@/lib/connectors/monitoring";
import { canUseFeature } from "@/lib/auth/entitlements";
import { summarizeJournal, type CurrencyTotal } from "@/lib/dashboard/summary";
import { getLearningProfileRow, listDashboardEntries, listLatestEvents, listLatestReviews, reviewedEntryIds } from "@/lib/dashboard/queries";
import { formatMoney } from "@/lib/domain/money";
import { currentPeriodMonth, formatDateTime, formatPeriodMonth } from "@/lib/domain/dates";
import { COURSE_CODES } from "@/lib/domain/enums";
import { localizedCourses, nextCourse } from "@/lib/learn/catalog";
import { getMyProgress } from "@/lib/learn/progress";
import { isEmptyProfile, normalizeLearningProfile, suggestedCourseOrder } from "@/lib/learn/path";
import { getMyIntensiveState, INTENSIVE_LESSON_COUNT, unlockedCount } from "@/lib/intensive/catalog";
import { fmt } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.dashboard.metaTitle };
}

const EVENT_KEYS = ["asset_event", "monthly_digest", "daily_brief", "onboarding_welcome", "renewal_reminder", "cancellation_confirmation"] as const;
type EventKey = (typeof EVENT_KEYS)[number] | "other";
const eventKey = (type: string): EventKey => ((EVENT_KEYS as readonly string[]).includes(type) ? (type as EventKey) : "other");

/**
 * Tableau de bord personnel : toutes les lectures passent par le client de session (RLS).
 * Les montants sont des versements mensuels DÉCLARÉS, jamais une valeur de portefeuille,
 * et ne sont jamais additionnés d'une devise à l'autre (src/lib/dashboard/summary.ts).
 */
export default async function DashboardPage() {
  const { profile } = await requireUser("/dashboard");
  const { t, locale } = await getI18n();
  const D = t.dashboard;
  const portfolioT = portfolioLabels(locale);
  const showPortfolios = portfoliosEnabled();

  const journalFull = canUseFeature(profile, "journal");
  const intensiveAllowed = canUseFeature(profile, "intensive_program");
  const period = currentPeriodMonth(profile.timezone);

  // Toutes les lectures partent EN PARALLÈLE (un seul aller-retour de latence) ; la RLS ne renvoie
  // que les lignes du membre, donc un membre sans journal reçoit simplement des listes vides.
  // Sous forte charge, une section qui échoue est remplacée par une valeur vide (page partielle
  // signalée), au lieu de faire tomber tout le tableau de bord.
  const report = (section: string) => (error: unknown) => captureError(error, { page: "dashboard", section });
  const [entriesR, reviewsR, reviewedR, eventsR, progressR, learningR, intensiveR, portfoliosR] = await Promise.all([
    settle(() => listDashboardEntries(), [], report("entries")),
    settle(() => listLatestReviews(3), [], report("reviews")),
    settle(() => reviewedEntryIds(period), new Set<string>(), report("reviewed")),
    settle(() => listLatestEvents(5), [], report("events")),
    settle(() => getMyProgress(profile.id), new Map(), report("progress")),
    settle(() => getLearningProfileRow(), null, report("learning")),
    intensiveAllowed ? settle(() => getMyIntensiveState(profile.id), null, report("intensive")) : Promise.resolve({ value: null, failed: false }),
    showPortfolios ? settle(() => listPortfolioSummaries(), [], report("portfolios")) : Promise.resolve({ value: [], failed: false }),
  ]);
  const entries = entriesR.value;
  const reviews = reviewsR.value;
  const reviewed = reviewedR.value;
  const events = eventsR.value;
  const progress = progressR.value;
  const learningRow = learningR.value;
  const intensive = intensiveR.value;
  const partial = [entriesR, reviewsR, reviewedR, eventsR, progressR, learningR, intensiveR].some((r) => r.failed);
  // Ancien abonné : le journal reste lisible s'il contient des lignes (lecture seule)
  const journalReadable = journalFull || entries.length > 0;

  const summary = summarizeJournal(entries);
  const entryNames = new Map(entries.map((e) => [e.id, e.assets?.name ?? t.journal.list.unavailableAsset]));
  const activeIds = entries.filter((e) => e.is_active).map((e) => e.id);
  const reviewedThisMonth = activeIds.filter((id) => reviewed.has(id)).length;

  // Progression : ordre suggéré si un profil d'apprentissage existe, sinon ordre du catalogue
  const courses = localizedCourses(locale);
  const completed = new Set([...progress.values()].filter((p) => p.completed).map((p) => p.course_code));
  const learning = normalizeLearningProfile(learningRow);
  const hasLearningProfile = Boolean(learningRow) && !isEmptyProfile(learning);
  const suggested = hasLearningProfile
    ? suggestedCourseOrder(profile.self_declared_level, learning)
        .filter((code) => !completed.has(code))
        .map((code) => courses.find((c) => c.code === code))
        .find(Boolean)
    : undefined;
  const next = suggested ?? nextCourse(completed, locale);
  const basicsDone = COURSE_CODES.filter((c) => completed.has(c)).length;

  const intensiveDone = intensive ? [...intensive.progress.values()].filter((p) => p.completed).length : 0;
  const intensiveUnlocked = intensive?.startedAt ? unlockedCount(intensive.startedAt, profile.timezone) : 0;

  const name = profile.display_name?.trim();

  const totalCard = (tot: CurrencyTotal) => (
    <div key={tot.currency} className="min-w-0">
      <p className="text-xs font-semibold text-slate-500">{tot.currency}</p>
      <p className="text-lg font-semibold tabular-nums">
        {formatMoney(tot.monthly, tot.currency, locale)} <span className="text-xs font-normal text-slate-500">{D.perMonth}</span>
      </p>
      <p className="text-xs text-slate-500">
        {fmt(D.perYear, { amount: formatMoney(tot.annual, tot.currency, locale) })} · {fmt(D.lines, { n: tot.lines })}
      </p>
      {tot.indicativeEur && (
        <p className="mt-1 text-xs text-slate-500">{fmt(D.xofIndicative, { amount: formatMoney(tot.indicativeEur.monthly, "EUR", locale) })}</p>
      )}
    </div>
  );

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl">{name ? fmt(D.helloName, { name }) : D.hello}</h1>
        <p className="mt-1 text-sm text-ink-soft">{D.intro}</p>
      </header>

      {partial && (
        <p role="status" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {D.partial}
        </p>
      )}

      <section aria-labelledby="contrib-title" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="contrib-title" className="text-xl">
            {D.contributionsTitle}
          </h2>
          {journalReadable && (
            <Link href="/journal" className="btn-secondary">
              {D.openJournal}
            </Link>
          )}
        </div>

        {!journalReadable ? (
          <div className="card flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-soft">{D.journalLocked}</p>
            <Link href="/upgrade?feature=journal&next=%2Fdashboard" className="btn">
              {D.seePlan}
            </Link>
          </div>
        ) : (
          <>
            {!journalFull && (
              <p role="note" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
                {D.readOnly}{" "}
                <Link href="/upgrade?feature=journal&next=%2Fdashboard" className="font-semibold underline">
                  {D.reactivate}
                </Link>
              </p>
            )}
            <p className="text-sm text-ink-soft">{D.contributionsNote}</p>

            {summary.activeLines === 0 ? (
              <div className="card flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-500">{D.noLines}</p>
                {journalFull && (
                  <Link href="/journal/new" className="btn-aurore">
                    {D.addLine}
                  </Link>
                )}
              </div>
            ) : (
              <>
                <div className="card">
                  <p className="mb-3 text-sm font-semibold">{D.byCurrency}</p>
                  <div className="grid gap-4 sm:grid-cols-3">{summary.byCurrency.map(totalCard)}</div>
                </div>
                <ul className="grid gap-4 sm:grid-cols-2">
                  {summary.wrappers.map((w) => (
                    <li key={w.wrapper} className="card space-y-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-lg font-semibold">{D.wrapperShort[w.wrapper]}</h3>
                        <span className="text-xs text-slate-500">{fmt(D.lines, { n: w.lines })}</span>
                      </div>
                      <div className="space-y-3">{w.totals.map(totalCard)}</div>
                    </li>
                  ))}
                </ul>
                <p className="text-sm text-ink-soft">{fmt(D.reviewStatus, { done: reviewedThisMonth, total: activeIds.length })}</p>
              </>
            )}
            {summary.archivedLines > 0 && <p className="text-xs text-slate-500">{fmt(D.archivedNote, { n: summary.archivedLines })}</p>}
          </>
        )}
      </section>

      {showPortfolios && <section aria-labelledby="portfolios-title" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="portfolios-title" className="text-xl">{portfolioT.title}</h2>
          <Link className="btn-secondary" href="/portefeuilles">{portfolioT.all}</Link>
        </div>
        <p className="text-sm text-ink-soft">{portfolioT.currencyNote} {portfolioT.onlyManual}</p>
        {portfoliosR.failed?<p role="status">{portfolioT.unavailable}</p>:portfoliosR.value.length
          ?<div className="grid gap-4 sm:grid-cols-2">{portfoliosR.value.map(account=><PortfolioCard key={account.id} account={account} locale={locale}/>)}</div>
          :<p>{portfolioT.noPortfolios}</p>}
      </section>}

      <section aria-labelledby="progress-title" className="space-y-4">
        <h2 id="progress-title" className="text-xl">
          {D.progressTitle}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="card space-y-2">
            <h3 className="font-semibold">{D.basics}</h3>
            <p className="text-sm">{fmt(D.basicsCount, { done: basicsDone, total: COURSE_CODES.length })}</p>
            <div
              className="h-2 overflow-hidden rounded-full bg-paper"
              role="progressbar"
              aria-label={D.basics}
              aria-valuemin={0}
              aria-valuemax={COURSE_CODES.length}
              aria-valuenow={basicsDone}
            >
              <div className="h-full rounded-full bg-gold" style={{ width: `${(basicsDone / COURSE_CODES.length) * 100}%` }} />
            </div>
            {next ? (
              <Link href={`/learn/${next.slug}`} className="inline-block text-sm font-bold text-gold underline-offset-4 hover:underline">
                {fmt(D.nextCourse, { title: next.title })}
              </Link>
            ) : (
              <p className="text-sm text-ink-soft">{D.allBasicsDone}</p>
            )}
            <p className="text-xs text-slate-500">
              {hasLearningProfile ? (
                D.profileSet
              ) : (
                <>
                  {D.profileEmpty}{" "}
                  <Link href="/questionnaire" className="font-semibold underline">
                    {D.profileLink}
                  </Link>
                </>
              )}
            </p>
          </div>

          <div className="card space-y-2">
            <h3 className="font-semibold">{D.intensive}</h3>
            {!intensiveAllowed ? (
              <>
                <p className="text-sm text-ink-soft">{D.intensiveLocked}</p>
                <Link href="/upgrade?feature=intensive_program&next=%2Fdashboard" className="btn-secondary">
                  {D.seePlan}
                </Link>
              </>
            ) : intensive?.startedAt ? (
              <>
                <p className="text-sm">
                  {fmt(D.intensiveCount, { done: intensiveDone, total: INTENSIVE_LESSON_COUNT, unlocked: intensiveUnlocked })}
                </p>
                <div
                  className="h-2 overflow-hidden rounded-full bg-paper"
                  role="progressbar"
                  aria-label={D.intensive}
                  aria-valuemin={0}
                  aria-valuemax={INTENSIVE_LESSON_COUNT}
                  aria-valuenow={intensiveDone}
                >
                  <div className="h-full rounded-full bg-gold" style={{ width: `${(intensiveDone / INTENSIVE_LESSON_COUNT) * 100}%` }} />
                </div>
                <Link href="/formation" className="inline-block text-sm font-bold text-gold underline-offset-4 hover:underline">
                  {t.intensive.nav}
                </Link>
              </>
            ) : (
              <>
                <p className="text-sm text-ink-soft">{D.intensiveNotStarted}</p>
                <Link href="/formation" className="btn-secondary">
                  {D.intensiveStart}
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {journalReadable && (
          <section aria-labelledby="notes-title" className="card space-y-3">
            <h2 id="notes-title" className="text-lg font-semibold">
              {D.notesTitle}
            </h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500">{D.noNotes}</p>
            ) : (
              <ol className="space-y-3">
                {reviews.map((r) => (
                  <li key={r.id} className="border-l-2 border-gold pl-3">
                    <Link href={`/journal/${r.journal_entry_id}`} className="text-sm font-semibold hover:underline">
                      {entryNames.get(r.journal_entry_id) ?? t.journal.list.unavailableAsset}
                    </Link>
                    <p className="text-xs capitalize text-slate-500">{formatPeriodMonth(r.period_month, locale)}</p>
                    <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm">{r.note}</p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}

        <section aria-labelledby="events-title" className="card space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="events-title" className="text-lg font-semibold">
              {D.eventsTitle}
            </h2>
            <Link href="/account" className="text-xs font-semibold text-gold underline-offset-4 hover:underline">
              {D.alertsLink}
            </Link>
          </div>
          {events.length === 0 ? (
            <p className="text-sm text-slate-500">{D.noEvents}</p>
          ) : (
            <ul className="divide-y divide-line">
              {events.map((e) => (
                <li key={e.id} className="py-2">
                  <p className="text-sm font-semibold">
                    {D.eventLabel[eventKey(e.event_type)]}
                    {e.assets?.name ? ` · ${e.assets.name}` : ""}
                  </p>
                  <p className="text-xs text-slate-500">{formatDateTime(e.created_at, profile.timezone, locale)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
