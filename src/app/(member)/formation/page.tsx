import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { canUseFeature, upgradePath } from "@/lib/auth/entitlements";
import { getMyIntensiveState, INTENSIVE_LESSON_COUNT, localizedLessons, localizedModules, unlockDate, unlockedCount } from "@/lib/intensive/catalog";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/config";
import { formatIsoDate } from "@/lib/domain/dates";
import { SubmitButton } from "@/components/ui";
import { startIntensive } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.intensive.metaTitle };
}

/**
 * Formation intensive : 24 cours, un par semaine, réservée aux abonnés.
 * Les membres gratuits voient le programme (titres) mais aucun contenu de cours.
 */
export default async function IntensiveProgramPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { profile, userId } = await requireUser("/formation");
  const { error } = await searchParams;
  const { t, locale } = await getI18n();
  const T = t.intensive;
  const paid = canUseFeature(profile, "intensive_program");
  const { startedAt, progress } = await getMyIntensiveState(userId);
  const open = paid ? unlockedCount(startedAt, profile.timezone) : 0;
  const lessons = localizedLessons(locale);
  const modules = localizedModules(locale);
  const done = [...progress.values()].filter((p) => p.completed).length;

  function status(n: number): { label: string; tone: string; href?: string } {
    const p = progress.get(n);
    if (p?.completed) return { label: fmt(T.statusDone, { score: p.best_score ?? 0 }), tone: "text-emerald-700", href: open >= n ? `/formation/${n}` : undefined };
    if (open >= n) {
      return p ? { label: fmt(T.statusTried, { score: p.best_score ?? 0 }), tone: "text-amber-700", href: `/formation/${n}` } : { label: T.statusOpen, tone: "text-gold", href: `/formation/${n}` };
    }
    if (paid && startedAt) return { label: fmt(T.statusLocked, { date: formatIsoDate(unlockDate(n, startedAt, profile.timezone)) }), tone: "text-slate-500" };
    return { label: T.statusLockedNoStart, tone: "text-slate-500" };
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-semibold text-slate-500">{T.subscribersOnly}</p>
        <h1 className="text-3xl sm:text-4xl">{T.title}</h1>
        <p className="text-ink-soft">{T.intro}</p>
      </header>

      <p role="note" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        {T.notAdvice}
      </p>

      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          {error === "plan" ? T.startPaidRequired : T.startFailed}
        </p>
      )}

      {!paid && startedAt && (
        <section className="card space-y-2">
          <h2 className="font-semibold">{T.pausedTitle}</h2>
          <p className="text-sm text-ink-soft">{T.pausedText}</p>
          <Link href={upgradePath("intensive_program", "/formation")} className="btn inline-block">
            {T.seeOffer}
          </Link>
        </section>
      )}

      {!paid && !startedAt && (
        <section className="card space-y-3">
          <h2 className="font-semibold">{T.lockedTitle}</h2>
          <p className="text-sm text-ink-soft">{T.lockedText}</p>
          <div className="flex flex-wrap gap-2">
            <Link href={upgradePath("intensive_program", "/formation")} className="btn">
              {T.seeOffer}
            </Link>
            <Link href="/learn" className="btn-secondary">
              {T.basicCourses}
            </Link>
          </div>
        </section>
      )}

      {paid && !startedAt && (
        <section className="card space-y-3">
          <h2 className="font-semibold">{T.startTitle}</h2>
          <p className="text-sm text-ink-soft">{T.startText}</p>
          <form action={startIntensive}>
            <SubmitButton>{T.startCta}</SubmitButton>
          </form>
        </section>
      )}

      {paid && startedAt && (
        <section className="card space-y-1">
          <p className="text-sm font-semibold">{fmt(T.progress, { done, open })}</p>
          <p className="text-xs text-slate-500">
            {fmt(T.startedOn, { date: formatIsoDate(unlockDate(1, startedAt, profile.timezone)) })} ·{" "}
            {open >= INTENSIVE_LESSON_COUNT ? T.allOpen : fmt(T.nextUnlock, { date: formatIsoDate(unlockDate(open + 1, startedAt, profile.timezone)) })}
          </p>
        </section>
      )}

      {modules.map((m) => (
        <section key={m.id} className="space-y-2" aria-labelledby={`module-${m.id}`}>
          <div>
            <h2 id={`module-${m.id}`} className="text-lg font-semibold">
              {m.title}
            </h2>
            <p className="text-xs text-slate-500">{m.subtitle}</p>
          </div>
          <ol className="space-y-2">
            {lessons
              .filter((l) => l.module === m.id)
              .map((l) => {
                const s = status(l.n);
                const inner = (
                  <>
                    <span className="text-xs font-semibold text-slate-500">
                      {fmt(T.lessonLabel, { n: l.n })} · {fmt(T.minutes, { minutes: l.minutes })}
                    </span>
                    <span className="block font-medium">{l.title}</span>
                    <span className={`block text-xs ${s.tone}`}>{s.label}</span>
                  </>
                );
                return (
                  <li key={l.n}>
                    {s.href ? (
                      <Link href={s.href} className="card block hover:border-gold">
                        {inner}
                      </Link>
                    ) : (
                      <div className="card opacity-75">{inner}</div>
                    )}
                  </li>
                );
              })}
          </ol>
        </section>
      ))}
    </div>
  );
}
