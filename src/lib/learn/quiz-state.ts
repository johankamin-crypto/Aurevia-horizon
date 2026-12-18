import type { QuestionResult } from "./grading.ts";

/** État renvoyé par les actions de quiz (partagé serveur / client, sans secret avant correction). */
export interface QuizState {
  ok: boolean;
  message?: string;
  attemptId?: string;
  score?: number;
  total?: number;
  passed?: boolean;
  results?: QuestionResult[];
  bestScore?: number | null;
  completed?: boolean;
  duplicate?: boolean;
  suggestions?: Array<{ title: string; href: string }>;
}

export const initialQuizState: QuizState = { ok: false };
