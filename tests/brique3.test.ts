import { test } from "node:test";
import assert from "node:assert/strict";
import { BLOCKS, COURSES, EXPRESS_QUESTION_IDS } from "../src/lib/learn/courses.data.ts";
import { GLOSSARY } from "../src/lib/learn/glossary.data.ts";
import { expressQuestions, expressSuggestions, grade, nextCourse, toPublic } from "../src/lib/learn/grading.ts";
import { findPrescriptiveTerms } from "../src/lib/domain/compliance.ts";
import { COURSE_CODES } from "../src/lib/domain/enums.ts";

test("8 cours dans l'ordre exact, alignés sur la contrainte SQL", () => {
  assert.deepEqual(
    COURSES.map((c) => c.code),
    [...COURSE_CODES],
  );
  assert.deepEqual(
    COURSES.map((c) => c.block),
    ["0", "0", "A", "A", "B", "B", "C", "C"],
  );
  assert.equal(new Set(COURSES.map((c) => c.slug)).size, 8);
  for (const c of COURSES) {
    assert.ok(/^[a-z0-9-]+$/.test(c.slug), `slug ${c.slug}`);
    assert.ok(c.summary.length > 80 && c.keyPoints.length >= 4 && c.limits.length >= 2, `contenu incomplet ${c.code}`);
    assert.ok(c.sources.every((s) => s.url.startsWith("https://")), `source non https ${c.code}`);
  }
});

test("quiz : 3 questions par cours, réponses valides, positions variées", () => {
  const ids = new Set<string>();
  const positions: number[] = [];
  for (const c of COURSES) {
    assert.equal(c.quiz.length, 3, c.code);
    for (const q of c.quiz) {
      assert.ok(!ids.has(q.id), `id dupliqué ${q.id}`);
      ids.add(q.id);
      assert.ok(q.id.startsWith(`${c.code}-`));
      assert.ok(q.options.length >= 3);
      assert.equal(new Set(q.options.map((o) => o.id)).size, q.options.length);
      const idx = q.options.findIndex((o) => o.id === q.correct);
      assert.ok(idx >= 0, `bonne réponse absente ${q.id}`);
      positions.push(idx);
      assert.ok(q.explanation.length > 20);
    }
  }
  // La bonne réponse n'est pas toujours à la même place
  for (const p of [0, 1, 2]) assert.ok(positions.filter((x) => x === p).length >= 4, `position ${p} sous-représentée`);
});

test("conformité éditoriale : aucun langage prescriptif dans les cours, quiz et glossaire", () => {
  for (const c of COURSES) {
    const text = [c.title, c.summary, ...c.keyPoints, ...c.limits, ...c.quiz.flatMap((q) => [q.prompt, q.explanation, ...q.options.map((o) => o.label)])].join("\n");
    assert.deepEqual(findPrescriptiveTerms(text), [], `cours ${c.code}`);
  }
  for (const g of GLOSSARY) assert.deepEqual(findPrescriptiveTerms(`${g.term} ${g.definition}`), [], g.id);
});

test("glossaire : termes exigés présents et références valides", () => {
  const ids = new Set<string>(GLOSSARY.map((g) => g.id));
  for (const required of ["ter", "replication_physique", "replication_synthetique", "liquidite", "carnet_ordres", "ordre_cours_limite", "horizon", "sgi", "reglement_t2", "irvm", "xof"]) {
    assert.ok(ids.has(required), `terme manquant ${required}`);
  }
  for (const c of COURSES) for (const id of c.glossary) assert.ok(ids.has(id), `${c.code} -> ${id}`);
  const t2 = GLOSSARY.find((g) => g.id === "xof")!;
  assert.match(t2.definition, /655,957/);
});

test("exemples chiffrés des cours exacts", () => {
  assert.equal(Math.round(1000 * 1.05 ** 2 * 100) / 100, 1102.5);
  assert.equal(Math.round((1 - 0.99 ** 10) * 1000) / 10, 9.6);
  assert.equal((650 / 10000) * 100, 6.5);
  assert.equal(650 * 0.9, 585);
  assert.equal(Math.round((585 / 10000) * 10000) / 100, 5.85);
  assert.equal((500 / 10000) * 100, 5);
  assert.equal(1000 * 0.002, 2);
});

test("correction côté serveur", () => {
  const quiz = COURSES[0]!.quiz;
  const all = Object.fromEntries(quiz.map((q) => [q.id, q.correct]));
  assert.equal(grade(quiz, all).score, 3);
  assert.equal(grade(quiz, {}).score, 0);
  const r = grade(quiz, { [quiz[0].id]: "zzz", [quiz[1].id]: quiz[1].correct });
  assert.equal(r.score, 1);
  assert.equal(r.results[0]!.chosenId, null);
  assert.equal(r.results[0]!.isCorrect, false);
  // La version publique ne contient ni réponse ni explication
  const pub = toPublic(quiz[0]);
  assert.ok(!("correct" in pub) && !("explanation" in pub));
});

test("quiz express : une question par bloc, suggestions sans verrou", () => {
  assert.equal(EXPRESS_QUESTION_IDS.length, 4);
  const qs = expressQuestions();
  assert.deepEqual(
    qs.map((x) => x.course.block),
    BLOCKS.map((b) => b.id),
  );
  const res = grade(
    qs.map((x) => x.question),
    { [qs[0]!.question.id]: qs[0]!.question.correct },
  );
  assert.equal(res.score, 1);
  assert.deepEqual(
    expressSuggestions(res.results).map((s) => s.firstCourseSlug),
    ["a1", "b1", "c1"],
  );
});

test("parcours complet : cours suivant suggéré", () => {
  assert.equal(nextCourse(new Set())?.code, "0.1");
  assert.equal(nextCourse(new Set(["0.1", "0.2"]))?.code, "A1");
  assert.equal(nextCourse(new Set(COURSE_CODES)), undefined);
});
