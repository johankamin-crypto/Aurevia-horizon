/**
 * Contenu pédagogique dans la langue demandée (module PUR, mémoïsé par langue).
 * Le français (courses.data.ts, glossary.data.ts) est la source ; en et es ne
 * remplacent que les textes. Repli : si un texte manquait (impossible en l'état,
 * vérifié par les tests), le texte français est conservé — jamais de champ vide.
 */
import type { Locale } from "../i18n/config.ts";
import { BLOCKS, COURSES, type BlockId, type Course } from "./courses.data.ts";
import { GLOSSARY, type GlossaryEntry } from "./glossary.data.ts";
import { BLOCKS_EN, COURSES_EN } from "./i18n/courses.en.ts";
import { BLOCKS_ES, COURSES_ES } from "./i18n/courses.es.ts";
import { GLOSSARY_EN, GLOSSARY_ES } from "./i18n/glossary.i18n.ts";
import type { BlockTranslations, CourseTranslations, GlossaryTranslations } from "./i18n/types.ts";

const COURSE_TEXT: Record<Exclude<Locale, "fr">, CourseTranslations> = { en: COURSES_EN, es: COURSES_ES };
const BLOCK_TEXT: Record<Exclude<Locale, "fr">, BlockTranslations> = { en: BLOCKS_EN, es: BLOCKS_ES };
const GLOSSARY_TEXT: Record<Exclude<Locale, "fr">, GlossaryTranslations> = { en: GLOSSARY_EN, es: GLOSSARY_ES };

const nonEmpty = (v: string | undefined, fallback: string) => (v && v.trim() ? v : fallback);

function localizeCourse(c: Course, locale: Exclude<Locale, "fr">): Course {
  const tr = COURSE_TEXT[locale][c.code];
  if (!tr) return c;
  const pickList = (src: string[], list: string[] | undefined) => (list && list.length === src.length ? list : src);
  return {
    ...c,
    title: nonEmpty(tr.title, c.title),
    summary: nonEmpty(tr.summary, c.summary),
    keyPoints: pickList(c.keyPoints, tr.keyPoints),
    limits: pickList(c.limits, tr.limits),
    sources: c.sources.map((s, i) => ({ url: s.url, label: nonEmpty(tr.sourceLabels[i], s.label) })),
    quiz: c.quiz.map((q) => {
      const qt = tr.quiz[q.id];
      return {
        ...q,
        prompt: nonEmpty(qt?.prompt, q.prompt),
        explanation: nonEmpty(qt?.explanation, q.explanation),
        options: q.options.map((o) => ({ id: o.id, label: nonEmpty(qt?.options[o.id], o.label) })),
      };
    }) as Course["quiz"],
  };
}

const courseCache = new Map<Locale, readonly Course[]>();
export function localizedCourses(locale: Locale = "fr"): readonly Course[] {
  if (locale === "fr") return COURSES;
  let list = courseCache.get(locale);
  if (!list) {
    list = COURSES.map((c) => localizeCourse(c, locale));
    courseCache.set(locale, list);
  }
  return list;
}

export function localizedBlocks(locale: Locale = "fr"): ReadonlyArray<{ id: BlockId; title: string; subtitle: string }> {
  if (locale === "fr") return BLOCKS;
  const tr = BLOCK_TEXT[locale];
  return BLOCKS.map((b) => ({ id: b.id, title: nonEmpty(tr[b.id]?.title, b.title), subtitle: nonEmpty(tr[b.id]?.subtitle, b.subtitle) }));
}

export function localizedGlossary(locale: Locale = "fr"): GlossaryEntry[] {
  if (locale === "fr") return [...GLOSSARY];
  const tr = GLOSSARY_TEXT[locale];
  return GLOSSARY.map((g) => ({ id: g.id, term: nonEmpty(tr[g.id]?.term, g.term), definition: nonEmpty(tr[g.id]?.definition, g.definition) }));
}
