"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ActionForm, SubmitButton } from "@/components/ui";
import { initialQuizState, type QuizState } from "@/lib/learn/quiz-state";
import type { PublicQuestion } from "@/lib/learn/grading";
import { useI18n } from "@/components/i18n-provider";
import { fmt } from "@/lib/i18n/config";

type Action = (prev: QuizState, formData: FormData) => Promise<QuizState>;

/**
 * Quiz à choix multiples. Le navigateur ne connaît PAS les bonnes réponses :
 * elles arrivent avec la correction du serveur.
 * Anti double-soumission : bouton désactivé pendant l'envoi + identifiant de
 * tentative unique (le serveur ignore un second envoi portant le même identifiant).
 */
export function QuizForm({
  questions,
  action,
  initialAttemptId,
  submitLabel,
  resultLabels,
}: {
  questions: PublicQuestion[];
  action: Action;
  initialAttemptId: string;
  submitLabel?: string;
  /** Remplace les libellés de validation (quiz à 5 questions de la formation intensive, par exemple). */
  resultLabels?: { passed: string; notPassed: string; best: string };
}) {
  const [state, formAction] = useActionState(action, initialQuizState);
  const { t, tr, locale } = useI18n();
  const Q = t.learn.quiz;
  const [attemptId, setAttemptId] = useState(initialAttemptId);
  const [round, setRound] = useState(0);

  const showResults = Boolean(state.results && state.attemptId === attemptId);

  if (showResults && state.results) {
    return (
      <div className="space-y-4" aria-live="polite">
        <div className={`rounded-lg px-4 py-3 ${state.passed === false ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-900"}`}>
          <p className="text-lg font-semibold">
            {fmt((locale === "fr" ? (state.score ?? 0) < 2 : state.score === 1) ? Q.scoreOne : Q.scoreOther, { n: state.score ?? 0, total: state.total ?? 0 })}
          </p>
          {state.passed !== undefined && (
            <p className="text-sm">
              {state.passed ? (resultLabels?.passed ?? Q.passed) : (resultLabels?.notPassed ?? Q.notPassed)}
              {typeof state.bestScore === "number" && <> {fmt(resultLabels?.best ?? Q.best, { score: state.bestScore })}</>}
            </p>
          )}
          {state.message && <p className="mt-1 text-sm">{tr(state.message)}</p>}
        </div>

        <ol className="space-y-3">
          {state.results.map((r, i) => (
            <li key={r.questionId} className="rounded-lg border border-slate-200 p-3">
              <p className="text-sm font-medium">
                {r.isCorrect ? "✓" : "✗"} {i + 1}. {r.prompt}
              </p>
              {!r.isCorrect && (
                <p className="mt-1 text-sm text-red-800">{fmt(Q.yourAnswer, { answer: r.chosenLabel ?? "—" })}</p>
              )}
              <p className="mt-1 text-sm text-emerald-800">{fmt(Q.correctAnswer, { answer: r.correctLabel })}</p>
              <p className="mt-1 text-sm text-ink-soft">{r.explanation}</p>
            </li>
          ))}
        </ol>

        {state.suggestions && state.suggestions.length > 0 && (
          <div className="rounded-lg bg-slate-50 p-3 text-sm">
            <p className="font-medium">{Q.suggestions}</p>
            <ul className="mt-1 list-disc pl-5">
              {state.suggestions.map((s) => (
                <li key={s.href}>
                  <Link href={s.href} className="text-gold underline">
                    {s.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setAttemptId(crypto.randomUUID()); // nouvelle tentative = nouvel identifiant
            setRound((r) => r + 1);
          }}
        >
          {Q.retry}
        </button>
      </div>
    );
  }

  return (
    <ActionForm key={round} action={formAction} className="space-y-5">
      <input type="hidden" name="attempt_id" value={attemptId} />
      {questions.map((q, i) => (
        <fieldset key={q.id} className="space-y-2">
          <legend className="text-sm font-medium">
            {i + 1}. {q.prompt}
          </legend>
          {q.options.map((o) => (
            <label key={o.id} className="flex cursor-pointer items-start gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm hover:border-gold has-[:checked]:border-gold has-[:checked]:bg-gold-soft">
              <input type="radio" name={`answer:${q.id}`} value={o.id} required className="mt-0.5" />
              <span>{o.label}</span>
            </label>
          ))}
        </fieldset>
      ))}
      {!state.ok && state.message && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          {tr(state.message)}
        </p>
      )}
      <SubmitButton pendingLabel={Q.correcting}>{submitLabel ?? Q.submit}</SubmitButton>
    </ActionForm>
  );
}
