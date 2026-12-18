import type { Metadata } from "next";
import Link from "next/link";
import { randomUUID } from "node:crypto";
import { requireUser } from "@/lib/auth/session";
import { hasPaidAccess } from "@/lib/auth/entitlements";
import { expressQuestions, toPublic } from "@/lib/learn/catalog";
import { LearningDisclaimer } from "@/components/learning-disclaimer";
import { QuizForm } from "@/components/quiz-form";
import { submitExpressQuiz } from "@/app/(member)/learn/actions";
import { fmt } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.learn.express.title };
}

export default async function ExpressQuizPage() {
  const { profile } = await requireUser("/onboarding/express");
  const { t, locale } = await getI18n();
  const E = t.learn.express;
  // Questions SANS les bonnes réponses, dans la langue du membre
  const questions = expressQuestions(locale).map((x) => toPublic(x.question));

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href="/onboarding" className="text-sm text-slate-500 hover:text-ink">
        {E.back}
      </Link>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">{E.title}</h1>
        <p className="text-sm text-ink-soft">{E.intro}</p>
        {profile.express_quiz_score !== null && <p className="text-xs text-slate-500">{fmt(E.last, { score: profile.express_quiz_score })}</p>}
        <LearningDisclaimer />
      </div>

      <section className="card">
        <QuizForm questions={questions} action={submitExpressQuiz} initialAttemptId={randomUUID()} submitLabel={E.submit} />
      </section>

      <div className="flex flex-wrap gap-2">
        <Link href="/learn" className="btn-secondary">
          {E.courses}
        </Link>
        <Link href="/assets" className="btn-secondary">
          {E.catalog}
        </Link>
        {hasPaidAccess(profile) ? (
          <Link href="/journal" className="btn-secondary">
            {E.journal}
          </Link>
        ) : (
          <Link href="/upgrade" className="btn-secondary">
            {E.upgrade}
          </Link>
        )}
      </div>
    </div>
  );
}
