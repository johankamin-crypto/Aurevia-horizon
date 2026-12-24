/**
 * Questionnaire de profil d'apprentissage et ordre de cours suggéré (module PUR, testé).
 *
 * Le profil ne sert qu'à ordonner les 8 cours existants : aucune donnée financière
 * personnelle n'est demandée et aucun produit n'est jamais proposé.
 */
import { COURSE_CODES, type CourseCode, type UserLevel } from "../domain/enums.ts";

export const KNOWLEDGE_TOPICS = ["stock_market", "etf", "pea", "brvm", "us_markets"] as const;
export type KnowledgeTopic = (typeof KNOWLEDGE_TOPICS)[number];

export const INTEREST_TOPICS = ["pea", "etf", "us_equities", "brvm", "emergency_savings", "real_estate"] as const;
export type InterestTopic = (typeof INTEREST_TOPICS)[number];

export const SITUATIONS = ["student", "employee", "self_employed", "job_seeker", "retired", "other"] as const;
export type Situation = (typeof SITUATIONS)[number];

export interface LearningProfile {
  knowledge: KnowledgeTopic[];
  interests: InterestTopic[];
  situation: Situation | null;
}

export const EMPTY_LEARNING_PROFILE: LearningProfile = { knowledge: [], interests: [], situation: null };

/** Nettoie une ligne lue en base (valeurs inconnues ignorées, doublons retirés). */
export function normalizeLearningProfile(row: { knowledge?: unknown; interests?: unknown; situation?: unknown } | null | undefined): LearningProfile {
  if (!row) return { ...EMPTY_LEARNING_PROFILE };
  const pick = <T extends string>(values: unknown, allowed: readonly T[]): T[] =>
    Array.isArray(values) ? [...new Set(values.filter((v): v is T => typeof v === "string" && (allowed as readonly string[]).includes(v)))] : [];
  const situation = typeof row.situation === "string" && (SITUATIONS as readonly string[]).includes(row.situation) ? (row.situation as Situation) : null;
  return { knowledge: pick(row.knowledge, KNOWLEDGE_TOPICS), interests: pick(row.interests, INTEREST_TOPICS), situation };
}

export function isEmptyProfile(p: LearningProfile): boolean {
  return p.knowledge.length === 0 && p.interests.length === 0 && p.situation === null;
}

/** Cours rattachés à chaque thème d'intérêt (dans l'ordre de lecture). */
const INTEREST_COURSES: Record<InterestTopic, CourseCode[]> = {
  pea: ["B1", "B2"],
  etf: ["B2", "B1"],
  us_equities: ["A1", "A2"],
  brvm: ["C1", "C2"],
  emergency_savings: ["0.2", "0.1"],
  real_estate: ["0.1"],
};

/** Cours couverts par une connaissance déjà acquise (placés en fin de parcours). */
const KNOWN_COURSES: Record<KnowledgeTopic, CourseCode[]> = {
  stock_market: ["0.1"],
  etf: ["B2"],
  pea: ["B1"],
  brvm: ["C1"],
  us_markets: ["A1"],
};

const FOUNDATIONS: CourseCode[] = ["0.1", "0.2"];

/**
 * Ordre de lecture suggéré des 8 cours :
 *   1. les fondations d'abord pour un débutant (ou sans réponse) ;
 *   2. puis les cours des thèmes choisis, dans l'ordre des thèmes ;
 *   3. puis les autres cours, dans l'ordre du catalogue ;
 *   4. les cours déjà connus passent en fin de liste (jamais retirés).
 * Les 8 cours figurent toujours une et une seule fois.
 */
export function suggestedCourseOrder(level: UserLevel | null | undefined, profile: LearningProfile): CourseCode[] {
  const order: CourseCode[] = [];
  const push = (c: CourseCode) => {
    if (!order.includes(c)) order.push(c);
  };

  const known = new Set(profile.knowledge.flatMap((k) => KNOWN_COURSES[k]));
  const beginner = !level || level === "beginner";

  if (beginner) FOUNDATIONS.forEach(push);
  for (const interest of profile.interests) INTEREST_COURSES[interest].filter((c) => !known.has(c)).forEach(push);
  COURSE_CODES.filter((c) => !known.has(c)).forEach(push);
  COURSE_CODES.forEach(push); // cours déjà connus, en dernier
  return order;
}
