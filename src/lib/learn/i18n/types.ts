import type { BlockId } from "../courses.data.ts";
import type { CourseCode } from "../../domain/enums.ts";

/**
 * Traduction d'un cours : seuls les TEXTES sont traduits. La structure (code,
 * slug, bloc, durée, identifiants de questions et d'options, bonne réponse,
 * URL des sources) reste celle de courses.data.ts : une traduction ne peut donc
 * jamais changer la correction d'un quiz.
 */
export interface QuestionText {
  prompt: string;
  /** Libellé par identifiant d'option (a, b, c). */
  options: Record<string, string>;
  explanation: string;
}

export interface CourseText {
  title: string;
  summary: string;
  keyPoints: string[];
  limits: string[];
  /** Libellés des sources, dans le même ordre que courses.data.ts (les URL ne changent pas). */
  sourceLabels: string[];
  quiz: Record<string, QuestionText>;
}

export type CourseTranslations = Record<CourseCode, CourseText>;

export type BlockTranslations = Record<BlockId, { title: string; subtitle: string }>;

export type GlossaryTranslations = Record<string, { term: string; definition: string }>;
