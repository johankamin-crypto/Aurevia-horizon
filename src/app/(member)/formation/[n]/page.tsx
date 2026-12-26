import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { requireUser } from "@/lib/auth/session";
import { canUseFeature } from "@/lib/auth/entitlements";
import {
  getMyIntensiveState,
  INTENSIVE_CONTENT_VERSION,
  INTENSIVE_LESSON_COUNT,
  lessonByNumber,
  unlockDate,
  unlockedCount,
} from "@/lib/intensive/catalog";
import { toPublic } from "@/lib/learn/grading";
import { localizedGlossary } from "@/lib/learn/catalog";
import { intensiveGlossaryIds } from "@/lib/learn/intensive-glossary";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/config";
import { formatIsoDate } from "@/lib/domain/dates";
import { QuizForm } from "@/components/quiz-form";
import { CourseStepper } from "@/components/course-stepper";
import { submitIntensiveQuiz } from "../actions";

function parseLesson(raw: string): number | null {
  if (!/^\d{1,2}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= 1 && n <= INTENSIVE_LESSON_COUNT ? n : null;
}

export async function generateMetadata({ params }: { params: Promise<{ n: string }> }): Promise<Metadata> {
  const { t } = await getI18n();
  const n = parseLesson((await params).n);
  return { title: n ? `${fmt(t.intensive.lessonLabel, { n })} · ${t.intensive.metaTitle}` : t.intensive.metaTitle };
}

/** Un cours de la formation intensive : abonnés uniquement, et seulement s'il est ouvert. */
export default async function IntensiveLessonPage({ params }: { params: Promise<{ n: string }> }) {
  const n = parseLesson((await params).n);
  if (!n) notFound();
  const { profile, userId } = await requireUser(`/formation/${n}`);
  if (!canUseFeature(profile, "intensive_program")) redirect("/formation");

  const { t, locale } = await getI18n();
  const T = t.intensive;
  const C = t.learn.course;
  const { startedAt, progress } = await getMyIntensiveState(userId);
  const open = unlockedCount(startedAt, profile.timezone);

  if (n > open) {
    return (
      <div className="space-y-4">
        <Link href="/formation" className="text-sm text-slate-500 hover:text-ink">
          {T.back}
        </Link>
        <section className="card space-y-2">
          <h1 className="text-2xl">{fmt(T.lessonLabel, { n })}</h1>
          <p className="text-sm text-ink-soft">
            {startedAt ? fmt(T.notYetOpen, { date: formatIsoDate(unlockDate(n, startedAt, profile.timezone)) }) : T.notStartedYet}
          </p>
        </section>
      </div>
    );
  }

  // Contenu serveur uniquement : seules les questions SANS réponses partent au navigateur
  const lesson = lessonByNumber(n, locale);
  if (!lesson) notFound();
  const p = progress.get(n);
  const terms = localizedGlossary(locale).filter((g) => intensiveGlossaryIds(n).some((id) => id === g.id));

  return (
    <article className="space-y-6">
      <Link href="/formation" className="text-sm text-slate-500 hover:text-ink">
        {T.back}
      </Link>

      <header className="space-y-2">
        <p className="text-xs font-semibold text-slate-500">
          {fmt(T.lessonLabel, { n })} · {fmt(T.minutes, { minutes: lesson.minutes })}
          {p && (
            <>
              {" · "}
              <span className={p.completed ? "text-emerald-700" : "text-amber-700"}>
                {fmt(p.completed ? T.statusDone : T.statusTried, { score: p.best_score ?? 0 })}
              </span>
            </>
          )}
        </p>
        <h1 className="text-3xl sm:text-4xl">{lesson.title}</h1>
        <p className="text-sm text-ink-soft">
          <span className="font-semibold">{T.objective} </span>
          {lesson.objective}
        </p>
        <p className="text-xs text-slate-500">{T.notAdvice}</p>
      </header>

      <CourseStepper
        labels={{ steps: C.steps, stepLesson: C.stepLesson, stepQuiz: C.stepQuiz, toQuiz: C.toQuiz, toLesson: C.toLesson }}
        lesson={
          <>
            {lesson.sections.map((s) => (
              <section key={s.heading} className="card space-y-2">
                <h2 className="font-semibold">{s.heading}</h2>
                <p className="text-sm leading-relaxed">{s.body}</p>
              </section>
            ))}

            <section className="card space-y-2 border-gold">
              <h2 className="font-semibold">{T.example}</h2>
              <p className="text-sm leading-relaxed">{lesson.example}</p>
            </section>

            <section className="card space-y-2">
              <h2 className="font-semibold">{T.keyPoints}</h2>
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
                {lesson.keyPoints.map((k) => (
                  <li key={k}>{k}</li>
                ))}
              </ul>
            </section>

            {terms.length > 0 && (
              <section className="card space-y-2">
                <h2 className="font-semibold">{C.glossary}</h2>
                <dl className="space-y-2 text-sm">
                  {terms.map((g) => (
                    <div key={g.id}>
                      <dt className="font-medium"><Link href={`/glossaire#${g.id}`} className="underline underline-offset-2">{g.term}</Link></dt>
                      <dd className="text-ink-soft">{g.definition}</dd>
                    </div>
                  ))}
                </dl>
                <Link href="/glossaire" className="text-xs text-gold underline">{C.fullGlossary}</Link>
              </section>
            )}

            <section className="card space-y-2 border-amber-200">
              <h2 className="font-semibold">{T.limits}</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {lesson.limits.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </section>
          </>
        }
        quiz={
          <section className="card space-y-4" aria-labelledby="quiz-title">
            <div>
              <h2 id="quiz-title" className="font-semibold">
                {T.quizTitle}
              </h2>
              <p className="text-xs text-slate-500">{T.quizHelp}</p>
            </div>
            <QuizForm
              questions={lesson.quiz.map(toPublic)}
              action={submitIntensiveQuiz.bind(null, n)}
              initialAttemptId={randomUUID()}
              resultLabels={{ passed: T.quizPassed, notPassed: T.quizNotPassed, best: T.quizBest }}
            />
          </section>
        }
      />

      <section className="space-y-1 text-xs text-slate-500">
        <p>
          {T.sources}{" "}
          {lesson.sources.map((s, i) => (
            <span key={s.url + s.label}>
              {i > 0 && " · "}
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline">
                {s.label}
              </a>
            </span>
          ))}
        </p>
        <p>{fmt(T.verifiedOn, { date: formatIsoDate(INTENSIVE_CONTENT_VERSION) })}</p>
      </section>

      <nav className="flex justify-between gap-2 text-sm" aria-label={C.prevNext}>
        {n > 1 ? (
          <Link href={`/formation/${n - 1}`} className="btn-secondary">
            {T.prev}
          </Link>
        ) : (
          <span />
        )}
        {n < open ? (
          <Link href={`/formation/${n + 1}`} className="btn-secondary">
            {T.next}
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </article>
  );
}
