/**
 * Formation intensive (24 cours, 1 par semaine, abonnés) — types partagés.
 * Les fichiers de contenu contiennent les BONNES RÉPONSES : ils ne sont importés
 * que par du code serveur (voir catalog.ts, protégé par `server-only`).
 */
import type { QuizQuestion } from "../learn/courses.data.ts";

export const INTENSIVE_LESSON_COUNT = 24;
export const INTENSIVE_QUIZ_SIZE = 5;
/** Identique à record_intensive_attempt() (migration 013). */
export const INTENSIVE_PASS_SCORE = 4;

export type ModuleId = 1 | 2 | 3 | 4 | 5 | 6;

export interface LessonSection {
  heading: string;
  body: string;
}

export interface IntensiveLesson {
  n: number;
  module: ModuleId;
  title: string;
  minutes: number;
  objective: string;
  sections: LessonSection[];
  /** Exemple chiffré, toujours fictif et pédagogique. */
  example: string;
  keyPoints: string[];
  limits: string[];
  sources: Array<{ label: string; url: string }>;
  quiz: QuizQuestion[];
}

export interface IntensiveModule {
  id: ModuleId;
  title: string;
  subtitle: string;
}

/** Traduction d'un cours : mêmes éléments, dans le même ordre ; les bonnes réponses ne changent pas. */
export interface LessonTranslation {
  title: string;
  objective: string;
  sections: LessonSection[];
  example: string;
  keyPoints: string[];
  limits: string[];
  quiz: Array<{ prompt: string; options: [string, string, string]; explanation: string }>;
}

export interface IntensiveTranslation {
  modules: Record<ModuleId, { title: string; subtitle: string }>;
  lessons: Record<number, LessonTranslation>;
}

/** Construit une question à 3 choix (a, b, c). */
export function q(id: string, prompt: string, options: [string, string, string], correct: "a" | "b" | "c", explanation: string): QuizQuestion {
  return {
    id,
    prompt,
    options: options.map((label, i) => ({ id: "abc"[i]!, label })),
    correct,
    explanation,
  };
}
