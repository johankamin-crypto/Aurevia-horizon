/**
 * Formation intensive : contenu (24 cours × 3 langues), conformité, calendrier hebdomadaire,
 * droits (abonnés) et non-divulgation des réponses.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LESSONS_FR, localizedLessons, localizedModules } from "../src/lib/intensive/lessons.data.ts";
import { INTENSIVE_EN } from "../src/lib/intensive/content/en.ts";
import { INTENSIVE_ES } from "../src/lib/intensive/content/es.ts";
import { INTENSIVE_PASS_SCORE, INTENSIVE_QUIZ_SIZE } from "../src/lib/intensive/types.ts";
import { unlockDate, unlockedCount } from "../src/lib/intensive/schedule.ts";
import { findPrescriptiveTerms } from "../src/lib/domain/compliance.ts";
import { PAID_FEATURES, canUseFeature } from "../src/lib/auth/entitlements.ts";
import { getMessages } from "../src/lib/i18n/messages/index.ts";

test("contenu : 24 cours numérotés 1 à 24, 4 par module, 3 parties, quiz de 5 questions à 3 choix", () => {
  assert.deepEqual(LESSONS_FR.map((l) => l.n), Array.from({ length: 24 }, (_, i) => i + 1));
  for (const m of [1, 2, 3, 4, 5, 6]) assert.equal(LESSONS_FR.filter((l) => l.module === m).length, 4, `module ${m}`);
  const ids = new Set<string>();
  for (const l of LESSONS_FR) {
    assert.equal(l.sections.length, 3, `cours ${l.n}`);
    assert.equal(l.quiz.length, INTENSIVE_QUIZ_SIZE, `cours ${l.n}`);
    assert.ok(l.sources.length >= 1 && l.sources.every((s) => s.url.startsWith("https://")), `sources ${l.n}`);
    assert.match(l.example, /^Exemple fictif/, `exemple ${l.n}`);
    for (const q of l.quiz) {
      assert.ok(!ids.has(q.id), q.id);
      ids.add(q.id);
      assert.equal(q.options.length, 3, q.id);
      assert.ok(q.options.some((o) => o.id === q.correct), q.id);
    }
  }
  const correct = LESSONS_FR.flatMap((l) => l.quiz.map((q) => q.correct));
  for (const letter of ["a", "b", "c"]) assert.ok(correct.filter((c) => c === letter).length >= 25, `bonne réponse « ${letter} » trop rare`);
});

test("traductions : anglais et espagnol complets, même structure que le français", () => {
  for (const tr of [INTENSIVE_EN, INTENSIVE_ES]) {
    for (const l of LESSONS_FR) {
      const t = tr.lessons[l.n];
      assert.ok(t, `cours ${l.n}`);
      assert.equal(t.sections.length, l.sections.length, `sections ${l.n}`);
      assert.equal(t.keyPoints.length, l.keyPoints.length, `points ${l.n}`);
      assert.equal(t.limits.length, l.limits.length, `limites ${l.n}`);
      assert.equal(t.quiz.length, l.quiz.length, `quiz ${l.n}`);
    }
  }
  // Les bonnes réponses ne dépendent pas de la langue
  const fr = localizedLessons("fr");
  for (const loc of ["en", "es"] as const) {
    const other = localizedLessons(loc);
    assert.deepEqual(other.flatMap((l) => l.quiz.map((q) => q.correct)), fr.flatMap((l) => l.quiz.map((q) => q.correct)));
    assert.notEqual(other[0]!.title, fr[0]!.title);
    assert.equal(localizedModules(loc).length, 6);
  }
});

test("conformité : aucun langage injonctif dans les 72 cours (fr, en, es) ni dans les textes de la rubrique", () => {
  for (const loc of ["fr", "en", "es"] as const) {
    for (const l of localizedLessons(loc)) {
      const text = [l.title, l.objective, l.example, ...l.keyPoints, ...l.limits, ...l.sections.flatMap((s) => [s.heading, s.body]), ...l.quiz.flatMap((q) => [q.prompt, q.explanation, ...q.options.map((o) => o.label)])].join("\n");
      assert.deepEqual(findPrescriptiveTerms(text), [], `${loc} cours ${l.n}`);
    }
    const T = getMessages(loc).intensive;
    assert.deepEqual(findPrescriptiveTerms(Object.values(T).join("\n")), [], loc);
  }
});

test("calendrier : cours 1 le jour du démarrage, +1 tous les 7 jours, plafonné à 24, dans le fuseau du profil", () => {
  const start = new Date("2027-01-04T10:00:00Z");
  const at = (days: number) => new Date(start.getTime() + days * 86_400_000);
  assert.equal(unlockedCount(null, "Europe/Paris"), 0);
  assert.equal(unlockedCount(start, "Europe/Paris", at(0)), 1);
  assert.equal(unlockedCount(start, "Europe/Paris", at(6)), 1);
  assert.equal(unlockedCount(start, "Europe/Paris", at(7)), 2);
  assert.equal(unlockedCount(start, "Europe/Paris", at(161)), 24);
  assert.equal(unlockedCount(start, "Europe/Paris", at(400)), 24);
  // Démarrage à 23 h 30 UTC = 0 h 30 le lendemain à Paris : le décompte suit la date locale
  const late = new Date("2027-01-04T23:30:00Z");
  assert.equal(unlockDate(1, late, "Europe/Paris"), "2027-01-05");
  assert.equal(unlockDate(2, late, "Europe/Paris"), "2027-01-12");
  assert.equal(unlockedCount(late, "Europe/Paris", new Date("2027-01-11T22:59:00Z")), 1);
  assert.equal(unlockedCount(late, "Europe/Paris", new Date("2027-01-11T23:01:00Z")), 2);
  assert.equal(unlockedCount(start, "Fuseau/Inconnu", at(7)), 2);
});

test("droits : la formation intensive est une fonction payante, libellée dans les 3 langues", () => {
  assert.equal(PAID_FEATURES.intensive_program.minTier, "investor");
  const free = { role: "member", subscription_tier: "free", subscription_status: "none" } as const;
  const paid = { role: "member", subscription_tier: "investor", subscription_status: "active" } as const;
  const admin = { role: "admin", subscription_tier: "free", subscription_status: "none" } as const;
  assert.equal(canUseFeature(free as never, "intensive_program"), false);
  assert.equal(canUseFeature(paid as never, "intensive_program"), true);
  assert.equal(canUseFeature(admin as never, "intensive_program"), true);
  for (const loc of ["fr", "en", "es"] as const) assert.ok(getMessages(loc).account.features.intensive_program.length > 10, loc);
  assert.equal(INTENSIVE_PASS_SCORE, 4);
});

test("sécurité : réponses côté serveur seulement, cours fermé vérifié AVANT la correction", () => {
  const catalog = readFileSync("src/lib/intensive/catalog.ts", "utf8");
  assert.match(catalog, /^import "server-only";/);
  const page = readFileSync("src/app/(member)/formation/[n]/page.tsx", "utf8");
  assert.match(page, /questions=\{lesson\.quiz\.map\(toPublic\)\}/);
  assert.ok(page.indexOf("if (n > open)") < page.indexOf("lessonByNumber(n, locale)"), "contenu chargé avant le contrôle d'ouverture");
  assert.match(page, /canUseFeature\(profile, "intensive_program"\)/);
  const actions = readFileSync("src/app/(member)/formation/actions.ts", "utf8");
  const gradeAt = actions.indexOf("grade(lesson.quiz");
  assert.ok(actions.indexOf('canUseFeature(profile, "intensive_program")') < gradeAt, "droits vérifiés après la correction");
  assert.ok(actions.indexOf("unlockedCount(startedAt") < gradeAt, "ouverture vérifiée après la correction");
  assert.match(actions, /createSupabaseAdminClient\(\)\.rpc\("record_intensive_attempt"/);
  for (const f of ["src/components/quiz-form.tsx", "src/app/(member)/formation/page.tsx"]) {
    assert.doesNotMatch(readFileSync(f, "utf8"), /lessons\.data|content\/fr-/, f);
  }
});

test("qualité des quiz : la bonne réponse n'est pas systématiquement la plus longue, aucun choix fantaisiste", () => {
  for (const loc of ["fr", "en", "es"] as const) {
    const qs = localizedLessons(loc).flatMap((l) => l.quiz);
    const longest = qs.filter((q) => {
      const len = (id: string) => q.options.find((o) => o.id === id)!.label.length;
      return q.options.every((o) => o.id === q.correct || len(o.id) < len(q.correct));
    }).length;
    assert.ok(longest <= qs.length * 0.45, `${loc} : ${longest}/${qs.length} bonnes réponses strictement les plus longues`);
    const labels = qs.flatMap((q) => q.options.map((o) => o.label.toLowerCase())).join("\n");
    assert.doesNotMatch(labels, /couleur|colour|color|beau site|nice site|bon de réduction/, loc);
  }
});

test("typographie : un montant n'est jamais séparé de son unité, ponctuation française protégée", () => {
  for (const loc of ["fr", "en", "es"] as const) {
    for (const l of localizedLessons(loc)) {
      const text = [l.example, ...l.sections.map((s) => s.body), ...l.quiz.flatMap((q) => [q.prompt, ...q.options.map((o) => o.label)])].join("\n");
      assert.doesNotMatch(text, /\d [€%]/, `${loc} cours ${l.n}`);
      assert.doesNotMatch(text, /\d \d{3}(?!\d)/, `${loc} cours ${l.n}`);
      if (loc === "fr") assert.doesNotMatch(text, / [:;?!]/, `fr cours ${l.n}`);
    }
  }
});

test("prix : 12,99 €/mois et 142,89 €/an (11 × 12,99 €) partout, anciens prix absents des textes", () => {
  assert.equal(Math.round(11 * 1299), 14289);
  for (const loc of ["fr", "en", "es"] as const) {
    const m = getMessages(loc);
    const texts = [m.common.home.paidPrice, m.common.home.paidYearly, m.account.upgrade.paidNote, m.account.upgrade.investorMonthly, m.account.upgrade.investorYearly].join("\n");
    assert.match(texts, /12[.,]99/, loc);
    assert.match(texts, /142[.,]89/, loc);
  }
  for (const f of ["src/lib/i18n/messages/account.ts", "src/lib/i18n/messages/common.ts", "src/lib/legal/documents.ts", "src/lib/agent/prompt.ts"]) {
    assert.doesNotMatch(readFileSync(f, "utf8"), /9[.,]99|119[.,]88/, f);
  }
});
