import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { randomUUID } from "node:crypto";
import { requireUser } from "@/lib/auth/session";
import { hasPaidAccess } from "@/lib/auth/entitlements";
import { UpgradeCta } from "@/components/upgrade-cta";
import { CONTENT_VERSION, courseBySlug, localizedCourses, localizedGlossary, toPublic } from "@/lib/learn/catalog";
import { fmt } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { getMyProgress } from "@/lib/learn/progress";
import { formatIsoDate } from "@/lib/domain/dates";
import { LearningDisclaimer } from "@/components/learning-disclaimer";
import { QuizForm } from "@/components/quiz-form";
import { CourseStepper } from "@/components/course-stepper";
import { ReportAnomalyDialog } from "@/components/report-anomaly-dialog";
import { submitCourseQuiz } from "../actions";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { t, locale } = await getI18n();
  const course = courseBySlug((await params).slug, locale);
  return { title: course ? `${course.code} · ${course.title}` : t.learn.course.fallbackTitle };
}

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { t, locale } = await getI18n();
  const C = t.learn.course;
  const course = courseBySlug(slug, locale);
  if (!course) notFound();
  const { profile } = await requireUser(`/learn/${slug}`);
  const progress = (await getMyProgress(profile.id)).get(course.code);

  const courses = localizedCourses(locale);
  const index = courses.findIndex((c) => c.code === course.code);
  const prev = courses[index - 1];
  const next = courses[index + 1];
  const terms = localizedGlossary(locale).filter((g) => (course.glossary as readonly string[]).includes(g.id));

  return (
    <article className="space-y-6">
      <Link href="/learn" className="text-sm text-slate-500 hover:text-ink">
        {C.allCourses}
      </Link>

      <header className="space-y-2">
        <p className="text-xs font-semibold text-slate-500">
          {fmt(C.header, { code: course.code, minutes: course.minutes })} ·{" "}
          {progress?.completed ? (
            <span className="text-emerald-700">{fmt(C.completed, { score: progress.best_score ?? 0 })}</span>
          ) : progress ? (
            <span className="text-amber-700">{fmt(C.attempted, { score: progress.best_score ?? 0 })}</span>
          ) : (
            C.notStarted
          )}
        </p>
        <h1 className="text-3xl sm:text-4xl">{course.title}</h1>
        <LearningDisclaimer />
      </header>

      <CourseStepper
        labels={{ steps: C.steps, stepLesson: C.stepLesson, stepQuiz: C.stepQuiz, toQuiz: C.toQuiz, toLesson: C.toLesson }}
        lesson={
          <>
            <section className="card space-y-2">
              <h2 className="font-semibold">{C.summary}</h2>
              <p className="text-sm leading-relaxed">{course.summary}</p>
            </section>

            <section className="card space-y-2">
              <h2 className="font-semibold">{C.keyPoints}</h2>
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
                {course.keyPoints.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </section>

            <section className="card space-y-2 border-amber-200">
              <h2 className="font-semibold">{C.limits}</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {course.limits.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </section>

            <section className="card space-y-2" aria-labelledby="glossary-title">
              <h2 id="glossary-title" className="font-semibold">
                {C.glossary}
              </h2>
              <dl className="space-y-2 text-sm">
                {terms.map((g) => (
                  <div key={g.id}>
                    <dt className="font-medium"><Link href={`/glossaire#${g.id}`} className="underline underline-offset-2">{g.term}</Link></dt>
                    <dd className="text-ink-soft">{g.definition}</dd>
                  </div>
                ))}
              </dl>
              <Link href="/glossaire" className="text-xs text-gold underline">
                {C.fullGlossary}
              </Link>
            </section>
          </>
        }
        quiz={
            <section className="card space-y-4" aria-labelledby="quiz-title">
              <div>
                <h2 id="quiz-title" className="font-semibold">
                  {C.quizTitle}
                </h2>
                <p className="text-xs text-slate-500">{C.quizHelp}</p>
              </div>
              <QuizForm questions={course.quiz.map(toPublic)} action={submitCourseQuiz.bind(null, course.code)} initialAttemptId={randomUUID()} />
            </section>
        }
      />

      <section className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="space-y-1">
          <p className="text-xs text-slate-500">{C.sources} {course.sources.map((s, i) => (
            <span key={s.url}>
              {i > 0 && " · "}
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline">
                {s.label}
              </a>
            </span>
          ))}</p>
          <p className="text-xs text-slate-500">{fmt(C.verifiedOn, { date: formatIsoDate(CONTENT_VERSION) })}</p>
        </div>
        <ReportAnomalyDialog targetType="course" targetId={course.code} label={t.common.report.courseLabel} />
      </section>

      {!hasPaidAccess(profile) && <UpgradeCta variant="inline" />}

      <nav className="flex justify-between gap-2 text-sm" aria-label={C.prevNext}>
        {prev ? (
          <Link href={`/learn/${prev.slug}`} className="btn-secondary">
            ← {prev.code}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={`/learn/${next.slug}`} className="btn-secondary">
            {next.code} →
          </Link>
        ) : (
          <Link href="/assets" className="btn-secondary">
            {C.exploreCatalog}
          </Link>
        )}
      </nav>
    </article>
  );
}
