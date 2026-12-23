"use client";

import { useRef, useState } from "react";

/**
 * Cours en deux étapes : on lit le cours, puis « Suivant » ouvre le quiz ;
 * « Précédent » revient au cours. Les deux ne sont jamais visibles ensemble.
 * Les deux panneaux restent montés (attribut hidden) : les réponses en cours
 * ou la correction affichée ne sont pas perdues quand on revient au cours.
 */
export function CourseStepper({
  lesson,
  quiz,
  labels,
}: {
  lesson: React.ReactNode;
  quiz: React.ReactNode;
  labels: { steps: string; stepLesson: string; stepQuiz: string; toQuiz: string; toLesson: string };
}) {
  const [step, setStep] = useState<0 | 1>(0);
  const topRef = useRef<HTMLDivElement>(null);

  const go = (next: 0 | 1) => {
    setStep(next);
    // On repart du haut de l'étape (sans animation si l'utilisateur la refuse)
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    topRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    topRef.current?.focus({ preventScroll: true });
  };

  const stepNames = [labels.stepLesson, labels.stepQuiz];

  return (
    <div className="space-y-5">
      <div ref={topRef} tabIndex={-1} className="scroll-mt-24 outline-none">
        <ol aria-label={labels.steps} className="grid grid-cols-2 gap-2">
          {stepNames.map((name, i) => (
            <li
              key={name}
              aria-current={step === i ? "step" : undefined}
              className={`rounded-2xl px-3 py-2 text-center text-xs font-extrabold sm:text-sm ${
                step === i ? "bg-violet text-white shadow-[0_3px_0_var(--color-nuit-2)]" : i < step ? "bg-gold-soft text-gold" : "bg-white text-ink-soft"
              }`}
            >
              {name}
            </li>
          ))}
        </ol>
      </div>

      <div hidden={step !== 0} className="space-y-5">
        {lesson}
        <div className="flex justify-end">
          <button type="button" className="btn-aurore" onClick={() => go(1)}>
            {labels.toQuiz} →
          </button>
        </div>
      </div>

      <div hidden={step !== 1} className="space-y-5">
        <div>
          <button type="button" className="btn-secondary" onClick={() => go(0)}>
            ← {labels.toLesson}
          </button>
        </div>
        {quiz}
      </div>
    </div>
  );
}
