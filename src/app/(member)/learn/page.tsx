import type { Metadata } from "next";
import { beginnerGuide } from "@/lib/learn/beginner";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { hasPaidAccess } from "@/lib/auth/entitlements";
import { UpgradeCta } from "@/components/upgrade-cta";
import { CONTENT_VERSION, localizedBlocks, localizedCourses, nextCourse } from "@/lib/learn/catalog";
import { getMyProgress } from "@/lib/learn/progress";
import { formatIsoDate } from "@/lib/domain/dates";
import { LearningDisclaimer } from "@/components/learning-disclaimer";
import { fmt } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isEmptyProfile, normalizeLearningProfile, suggestedCourseOrder } from "@/lib/learn/path";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.learn.index.title };
}

export default async function LearnPage() {
  const { profile } = await requireUser("/learn");
  const { t, locale } = await getI18n();
  const L = t.learn.index;
  const B = beginnerGuide(locale);
  const courses = localizedCourses(locale);
  const progress = await getMyProgress(profile.id);
  const completed = new Set([...progress.values()].filter((p) => p.completed).map((p) => p.course_code));
  const supabase = await createSupabaseServerClient();
  const { data: learningRow } = await supabase.from("learning_profiles").select("knowledge, interests, situation").maybeSingle();
  const learning = normalizeLearningProfile(learningRow);
  const hasLearningProfile = Boolean(learningRow) && !isEmptyProfile(learning);
  // Avec un profil d'apprentissage : prochain cours selon l'ordre suggéré ; sinon, ordre du catalogue
  const suggestedNext = hasLearningProfile
    ? suggestedCourseOrder(profile.self_declared_level, learning)
        .filter((code) => !completed.has(code))
        .map((code) => courses.find((c) => c.code === code))
        .find(Boolean)
    : undefined;
  const next = suggestedNext ?? nextCourse(completed, locale);
  const G = t.guide;

  // Gamification : uniquement à partir des cours validés (jamais d'un investissement)
  const done = completed.size;
  const thresholds = [3, 6, 8]; // cours validés pour atteindre les niveaux 2, 3 et 4
  const levelIndex = thresholds.filter((n) => done >= n).length; // 0 à 3
  const nextThreshold = thresholds[levelIndex];
  const points = done * 40;
  const pct = Math.round((done / courses.length) * 100);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl">{L.title}</h1>
        <p className="max-w-2xl text-sm text-ink-soft">{L.intro}</p>
        <LearningDisclaimer />
      </div>

      <Link href="/debuter" className="card block border-gold">
        <span className="font-semibold">{B.shortLink}</span>
        <span className="mt-1 block text-sm text-ink-soft">{B.intro}</span>
      </Link>

      <section className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="card space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-extrabold text-gold">{fmt(L.level, { n: levelIndex + 1, name: L.levelNames[levelIndex] ?? "" })}</p>
            <p className="text-sm font-bold text-ink-soft">{fmt(L.points, { n: points })}</p>
          </div>
          <div
            className="h-3.5 overflow-hidden rounded-full bg-gold-soft"
            role="progressbar"
            aria-valuenow={done}
            aria-valuemin={0}
            aria-valuemax={courses.length}
            aria-label={fmt(L.coursesCount, { done, total: courses.length })}
          >
            <div className="h-full rounded-full bg-bleu" style={{ width: `${pct}%` }} />
          </div>
          <p className="font-display text-2xl font-extrabold leading-tight text-ink sm:text-[1.7rem]">
            {nextThreshold ? fmt(L.toNextLevel, { n: nextThreshold - done, level: levelIndex + 2 }) : L.maxLevel}
          </p>
          <p className="text-xs text-ink-soft">{L.pointsNote}</p>
        </div>

        {next && (
          <Link
            href={`/learn/${next.slug}`}
            className="group flex items-center gap-4 rounded-3xl bg-action p-5 text-white shadow-[0_5px_0_var(--color-action-dark)] transition-transform active:translate-y-[3px] sm:p-6"
          >
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/20" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-extrabold opacity-90">
                {done === 0 ? L.start : L.continue} · {next.minutes} min
              </span>
              <span className="block font-display text-xl font-extrabold leading-tight">
                {next.code} · {next.title}
              </span>
              <span className="mt-1 inline-block text-sm font-extrabold underline-offset-4 group-hover:underline">
                {done === 0 ? L.ctaStart : L.cta} →
              </span>
            </span>
          </Link>
        )}
      </section>

      <Link href="/formation" className="card block border-gold hover:border-gold">
        <span className="font-semibold">{t.intensive.learnLink}</span>
        <span className="mt-1 block text-sm text-ink-soft">{t.intensive.intro}</span>
      </Link>

      <section className="flex flex-wrap gap-3" aria-label={G.questionnaire.pathTitle}>
        <Link href="/questionnaire" className="btn-secondary">
          {hasLearningProfile ? G.questionnaire.ctaEdit : G.questionnaire.cta}
        </Link>
        <Link href="/guide" className="btn-secondary">
          {G.questionnaire.askGuide}
        </Link>
        <Link href="/immobilier" className="btn-secondary">
          {t.realestate.title}
        </Link>
      </section>

      <section className="space-y-3" aria-labelledby="badges-title">
        <div className="flex items-baseline justify-between">
          <h2 id="badges-title" className="text-xl">
            {L.badges}
          </h2>
          <span className="text-sm font-extrabold text-gold">{fmt(L.badgesCount, { done, total: courses.length })}</span>
        </div>
        <ul className="grid grid-cols-4 gap-2.5 sm:grid-cols-8">
          {courses.map((c) => {
            const earned = completed.has(c.code);
            return (
              <li key={c.code}>
                <Link
                  href={`/learn/${c.slug}`}
                  title={c.title}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl px-1 py-3 text-center ${
                    earned ? "bg-white shadow-[0_4px_0_var(--color-bleu-soft)]" : "border-2 border-dashed border-bleu-soft bg-gold-soft/60"
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-full font-display text-sm font-extrabold ${
                      earned ? "bg-bleu text-white" : "bg-white text-ink-soft"
                    }`}
                  >
                    {earned ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="m5 12 5 5 9-10" />
                      </svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="5" y="11" width="14" height="9" rx="2" />
                        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                      </svg>
                    )}
                  </span>
                  <span className={`text-[11px] font-extrabold ${earned ? "text-ink" : "text-ink-soft"}`}>{c.code}</span>
                  <span className="sr-only">{earned ? fmt(L.completed, { score: progress.get(c.code)?.best_score ?? 0 }) : L.notStarted}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Niveau ressenti, repère calculé et quiz express : trois informations distinctes */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="card">
          <p className="text-xs font-bold text-ink-soft">{L.declaredLevel}</p>
          <p className="mt-1 font-extrabold">{profile.self_declared_level ? t.labels.level[profile.self_declared_level] : L.notProvided}</p>
          <Link href="/onboarding" className="mt-1 inline-block text-xs font-bold text-gold underline">
            {L.edit}
          </Link>
        </div>
        <div className="card">
          <p className="text-xs font-bold text-ink-soft">{L.validatedProgress}</p>
          <p className="mt-1 font-extrabold">{fmt(L.coursesCount, { done, total: courses.length })}</p>
          <p className="text-xs text-ink-soft">{fmt(L.computedLevel, { level: profile.effective_level ? t.labels.level[profile.effective_level] : "—" })}</p>
        </div>
        <div className="card">
          <p className="text-xs font-bold text-ink-soft">{L.expressQuiz}</p>
          <p className="mt-1 font-extrabold">{profile.express_quiz_score !== null ? `${profile.express_quiz_score} / 4` : L.notYet}</p>
          <Link href="/onboarding/express" className="mt-1 inline-block text-xs font-bold text-gold underline">
            {profile.express_quiz_score !== null ? L.redo : L.doIt}
          </Link>
        </div>
      </section>

      {localizedBlocks(locale).map((block) => (
        <section key={block.id} className="space-y-3" aria-labelledby={`block-${block.id}`}>
          <div>
            <h2 id={`block-${block.id}`} className="text-xl">
              {block.title}
            </h2>
            <p className="text-sm text-slate-500">{block.subtitle}</p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {courses
              .filter((c) => c.block === block.id)
              .map((c) => {
                const p = progress.get(c.code);
                return (
                  <li key={c.code}>
                    <Link href={`/learn/${c.slug}`} className="card block h-full hover:border-bleu-soft">
                      <p className="text-xs font-semibold text-slate-500">
                        {c.code} · {c.minutes} min
                      </p>
                      <p className="font-display text-lg font-bold leading-snug">{c.title}</p>
                      <p className="mt-2 text-xs">
                        {p?.completed ? (
                          <span className="badge bg-emerald-50 text-emerald-800">{fmt(L.completed, { score: p.best_score ?? 0 })}</span>
                        ) : p ? (
                          <span className="badge bg-amber-50 text-amber-800">{fmt(L.attempted, { score: p.best_score ?? 0 })}</span>
                        ) : (
                          <span className="badge bg-slate-100 text-slate-600">{L.notStarted}</span>
                        )}
                      </p>
                    </Link>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}

      {!hasPaidAccess(profile) && <UpgradeCta variant="card" next="/journal" />}

      <p className="text-xs text-slate-500">{fmt(L.verifiedOn, { date: formatIsoDate(CONTENT_VERSION) })}</p>
    </div>
  );
}
