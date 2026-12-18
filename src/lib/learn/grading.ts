import { EXPRESS_QUESTION_IDS, type BlockId, type Course, type QuizQuestion } from "./courses.data.ts";
import { localizedBlocks, localizedCourses } from "./localize.ts";
import type { Locale } from "../i18n/config.ts";

/** Question telle qu'envoyée au navigateur : SANS la bonne réponse ni l'explication. */
export interface PublicQuestion {
  id: string;
  prompt: string;
  options: Array<{ id: string; label: string }>;
}

export interface QuestionResult {
  questionId: string;
  prompt: string;
  chosenId: string | null;
  chosenLabel: string | null;
  correctId: string;
  correctLabel: string;
  isCorrect: boolean;
  explanation: string;
}

export function toPublic(q: QuizQuestion): PublicQuestion {
  return { id: q.id, prompt: q.prompt, options: q.options.map((o) => ({ id: o.id, label: o.label })) };
}

export function courseBySlug(slug: string, locale: Locale = "fr"): Course | undefined {
  return localizedCourses(locale).find((c) => c.slug === slug);
}

export function courseByCode(code: string, locale: Locale = "fr"): Course | undefined {
  return localizedCourses(locale).find((c) => c.code === code);
}

/** Correction côté serveur. Une réponse absente ou inconnue compte comme fausse. */
export function grade(questions: readonly QuizQuestion[], answers: Record<string, string | undefined>): { score: number; results: QuestionResult[] } {
  const results = questions.map((q): QuestionResult => {
    const chosen = answers[q.id];
    const chosenOpt = q.options.find((o) => o.id === chosen);
    const correctOpt = q.options.find((o) => o.id === q.correct)!;
    return {
      questionId: q.id,
      prompt: q.prompt,
      chosenId: chosenOpt?.id ?? null,
      chosenLabel: chosenOpt?.label ?? null,
      correctId: correctOpt.id,
      correctLabel: correctOpt.label,
      isCorrect: chosenOpt?.id === q.correct,
      explanation: q.explanation,
    };
  });
  return { score: results.filter((r) => r.isCorrect).length, results };
}

export const PASS_SCORE = 2; // sur 3, identique à record_quiz_attempt()

export function expressQuestions(locale: Locale = "fr"): Array<{ question: QuizQuestion; course: Course }> {
  const all = new Map(localizedCourses(locale).flatMap((c) => c.quiz.map((q) => [q.id, { q, course: c }] as const)));
  return EXPRESS_QUESTION_IDS.map((id) => {
    const found = all.get(id);
    if (!found) throw new Error(`Question express introuvable : ${id}`);
    return { question: found.q, course: found.course };
  });
}

/** Pour le quiz express : blocs où une révision peut aider (suggestion pédagogique, jamais un verrou). */
export function expressSuggestions(results: QuestionResult[], locale: Locale = "fr"): Array<{ block: BlockId; title: string; firstCourseSlug: string }> {
  const items = expressQuestions(locale);
  const courses = localizedCourses(locale);
  const blocks = localizedBlocks(locale);
  return results.flatMap((r, i) => {
    if (r.isCorrect) return [];
    const block = items[i]!.course.block;
    const first = courses.find((c) => c.block === block)!;
    return [{ block, title: blocks.find((b) => b.id === block)!.title, firstCourseSlug: first.slug }];
  });
}

/** Cours suivant suggéré pour le parcours complet : premier cours non validé, dans l'ordre. */
export function nextCourse(completedCodes: ReadonlySet<string>, locale: Locale = "fr"): Course | undefined {
  return localizedCourses(locale).find((c) => !completedCodes.has(c.code));
}
