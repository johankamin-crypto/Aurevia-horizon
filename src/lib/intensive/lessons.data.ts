/**
 * Formation intensive — contenu de référence (français) et localisation.
 * ⚠ Contient les BONNES RÉPONSES : importé uniquement par catalog.ts (server-only) et par les tests.
 */
import type { Locale } from "../i18n/config.ts";
import { LESSONS_FR_1 } from "./content/fr-1.ts";
import { LESSONS_FR_2 } from "./content/fr-2.ts";
import { LESSONS_FR_3 } from "./content/fr-3.ts";
import { LESSONS_FR_4 } from "./content/fr-4.ts";
import { LESSONS_FR_5 } from "./content/fr-5.ts";
import { LESSONS_FR_6 } from "./content/fr-6.ts";
import { INTENSIVE_EN } from "./content/en.ts";
import { INTENSIVE_ES } from "./content/es.ts";
import type { IntensiveLesson, IntensiveModule, IntensiveTranslation, ModuleId } from "./types.ts";

export const INTENSIVE_CONTENT_VERSION = "2026-12-24";

export const MODULES_FR: readonly IntensiveModule[] = [
  { id: 1, title: "Module 1 — Budget et bases", subtitle: "Situation financière, budget, réserve de précaution, inflation" },
  { id: 2, title: "Module 2 — Crédit et dettes", subtitle: "TAEG, intérêts composés, surendettement, crédit immobilier" },
  { id: 3, title: "Module 3 — Épargne et placements", subtitle: "Livrets, assurance vie, risque et horizon, diversification" },
  { id: 4, title: "Module 4 — Les marchés financiers", subtitle: "Actions, obligations, fonds et ETF, frais" },
  { id: 5, title: "Module 5 — Enveloppes, fiscalité, devises, immobilier", subtitle: "CTO, PEA, PER, impôts, change, pierre" },
  { id: 6, title: "Module 6 — Comportement, protection et méthode", subtitle: "Biais, arnaques, lecture de l'information, méthode personnelle" },
];

export const LESSONS_FR: readonly IntensiveLesson[] = [
  ...LESSONS_FR_1,
  ...LESSONS_FR_2,
  ...LESSONS_FR_3,
  ...LESSONS_FR_4,
  ...LESSONS_FR_5,
  ...LESSONS_FR_6,
];

const TRANSLATIONS: Partial<Record<Locale, IntensiveTranslation>> = { en: INTENSIVE_EN, es: INTENSIVE_ES };

/**
 * Typographie : espaces insécables pour qu'un nombre ne soit jamais séparé de son unité
 * (« 1 900 € », « 3 % ») ni la ponctuation double de son mot en français (« : », « ? », « » »).
 */
const NBSP = "\u00A0";
const NNBSP = "\u202F";
export function typeset(text: string, locale: Locale): string {
  let t = text
    .replace(/(\d) (?=\d{3}(?!\d))/g, `$1${NNBSP}`)
    .replace(/(\d) (€|%|XOF|\$)/g, `$1${NBSP}$2`)
    .replace(/(€|\$)(\d)/g, "$1$2");
  if (locale === "fr") t = t.replace(/ ([:;?!»])/g, `${NBSP}$1`).replace(/« /g, `«${NBSP}`);
  if (locale === "es") t = t.replace(/« /g, `«${NBSP}`).replace(/ »/g, `${NBSP}»`);
  return t;
}

function typesetLesson(l: IntensiveLesson, locale: Locale): IntensiveLesson {
  const ts = (x: string) => typeset(x, locale);
  return {
    ...l,
    title: ts(l.title),
    objective: ts(l.objective),
    sections: l.sections.map((s) => ({ heading: ts(s.heading), body: ts(s.body) })),
    example: ts(l.example),
    keyPoints: l.keyPoints.map(ts),
    limits: l.limits.map(ts),
    quiz: l.quiz.map((q) => ({ ...q, prompt: ts(q.prompt), explanation: ts(q.explanation), options: q.options.map((o) => ({ ...o, label: ts(o.label) })) })),
  };
}

function translateLesson(base: IntensiveLesson, tr: IntensiveTranslation | undefined): IntensiveLesson {
  const t = tr?.lessons[base.n];
  if (!t) return base;
  return {
    ...base,
    title: t.title,
    objective: t.objective,
    sections: t.sections,
    example: t.example,
    keyPoints: t.keyPoints,
    limits: t.limits,
    // Mêmes identifiants et mêmes bonnes réponses : seuls les textes changent
    quiz: base.quiz.map((question, i) => {
      const tq = t.quiz[i];
      if (!tq) return question;
      return {
        ...question,
        prompt: tq.prompt,
        explanation: tq.explanation,
        options: question.options.map((o, j) => ({ id: o.id, label: tq.options[j] ?? o.label })),
      };
    }),
  };
}

export function localizedLessons(locale: Locale): IntensiveLesson[] {
  const tr = TRANSLATIONS[locale];
  return LESSONS_FR.map((l) => typesetLesson(translateLesson(l, tr), locale));
}

export function localizedModules(locale: Locale): IntensiveModule[] {
  const tr = TRANSLATIONS[locale];
  return MODULES_FR.map((m) => (tr ? { id: m.id, ...tr.modules[m.id as ModuleId] } : m));
}

export function lessonByNumber(n: number, locale: Locale): IntensiveLesson | undefined {
  return localizedLessons(locale).find((l) => l.n === n);
}
