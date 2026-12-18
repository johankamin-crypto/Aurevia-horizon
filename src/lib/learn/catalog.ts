import "server-only";
/**
 * Point d'entrée SERVEUR du contenu pédagogique.
 * `server-only` garantit que les bonnes réponses (courses.data.ts) ne peuvent
 * jamais être importées dans un composant client : le build échouerait.
 *
 * Performance : le contenu est statique et compilé avec l'application. Il est
 * servi depuis la mémoire du processus (aucun appel base, Redis ou externe au clic),
 * ce qui est le cache le plus rapide possible pour 20 000 utilisateurs.
 * Seule la progression personnelle (≤ 8 lignes indexées) est lue en base.
 */
export { BLOCKS, COURSES, CONTENT_VERSION } from "./courses.data";
export type { BlockId, Course } from "./courses.data";
export { GLOSSARY } from "./glossary.data";
export { localizedBlocks, localizedCourses, localizedGlossary } from "./localize";
export type { GlossaryId } from "./glossary.data";
export {
  courseByCode,
  courseBySlug,
  expressQuestions,
  expressSuggestions,
  grade,
  nextCourse,
  PASS_SCORE,
  toPublic,
} from "./grading";
export type { PublicQuestion, QuestionResult } from "./grading";
