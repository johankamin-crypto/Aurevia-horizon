import type { Metadata } from "next";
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

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.learn.index.title };
}

export default async function LearnPage() {
  const { profile } = await requireUser("/learn");
  const { t, locale } = await getI18n();
  const L = t.learn.index;
  const courses = localizedCourses(locale);
  const progress = await getMyProgress(profile.id);
  const completed = new Set([...progress.values()].filter((p) => p.completed).map((p) => p.course_code));
  const next = nextCourse(completed, locale);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">{L.title}</h1>
        <p className="text-sm text-ink-soft">{L.intro}</p>
        <LearningDisclaimer />
      </div>

      {/* Niveau ressenti et progression validée : deux informations distinctes */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="card">
          <p className="text-xs text-slate-500">{L.declaredLevel}</p>
          <p className="mt-1 font-semibold">{profile.self_declared_level ? t.labels.level[profile.self_declared_level] : L.notProvided}</p>
          <Link href="/onboarding" className="mt-1 inline-block text-xs text-gold underline">
            {L.edit}
          </Link>
        </div>
        <div className="card">
          <p className="text-xs text-slate-500">{L.validatedProgress}</p>
          <p className="mt-1 font-semibold">{fmt(L.coursesCount, { done: completed.size, total: courses.length })}</p>
          <p className="text-xs text-slate-500">{fmt(L.computedLevel, { level: profile.effective_level ? t.labels.level[profile.effective_level] : "—" })}</p>
        </div>
        <div className="card">
          <p className="text-xs text-slate-500">{L.expressQuiz}</p>
          <p className="mt-1 font-semibold">{profile.express_quiz_score !== null ? `${profile.express_quiz_score} / 4` : L.notYet}</p>
          <Link href="/onboarding/express" className="mt-1 inline-block text-xs text-gold underline">
            {profile.express_quiz_score !== null ? L.redo : L.doIt}
          </Link>
        </div>
      </section>

      {next && (
        <Link href={`/learn/${next.slug}`} className="card flex items-center justify-between gap-3 hover:border-gold">
          <span>
            <span className="block text-xs text-slate-500">{completed.size === 0 ? L.start : L.continue}</span>
            <span className="font-semibold">
              {next.code} · {next.title}
            </span>
          </span>
          <span aria-hidden>→</span>
        </Link>
      )}

      {localizedBlocks(locale).map((block) => (
        <section key={block.id} className="space-y-3" aria-labelledby={`block-${block.id}`}>
          <div>
            <h2 id={`block-${block.id}`} className="font-semibold">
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
                    <Link href={`/learn/${c.slug}`} className="card block h-full hover:border-gold">
                      <p className="text-xs font-semibold text-slate-500">
                        {c.code} · {c.minutes} min
                      </p>
                      <p className="font-medium">{c.title}</p>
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
