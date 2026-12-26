import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beginnerGuide, beginnerSources } from "../src/lib/learn/beginner.ts";
import { INTENSIVE_GLOSSARY, intensiveGlossaryIds } from "../src/lib/learn/intensive-glossary.ts";
import { localizedCourses, localizedGlossary } from "../src/lib/learn/localize.ts";
import { localizedLessons } from "../src/lib/intensive/lessons.data.ts";
import { LOCALES } from "../src/lib/i18n/config.ts";
import { findPrescriptiveTerms } from "../src/lib/domain/compliance.ts";

test("beginner guide: 5 ordered steps, all 8 free lessons, valid glossary anchors in every locale", () => {
  for (const locale of LOCALES) {
    const guide = beginnerGuide(locale);
    assert.deepEqual(guide.steps.map(s => s.id), ["budget", "risks", "instruments", "markets", "follow"]);
    const slugs = guide.steps.flatMap(s => [...s.lessons]);
    assert.deepEqual([...slugs].sort(), localizedCourses(locale).map(c => c.slug).sort());
    assert.equal(new Set(slugs).size, 8);
    const glossary = new Set(localizedGlossary(locale).map(g => g.id));
    assert.equal(glossary.size, localizedGlossary(locale).length);
    for (const step of guide.steps) {
      assert.ok(step.title.length > 4 && step.text.length > 20);
      for (const term of step.terms) assert.ok(glossary.has(term), `${locale} missing ${term}`);
    }
    assert.ok(guide.distinction.includes("Horizon"));
    assert.match(guide.market, /EUR.*USD.*XOF/);
    assert.ok(guide.example.includes("−5 %") || guide.example.includes("−5%"));
    const text = JSON.stringify(guide);
    assert.deepEqual(findPrescriptiveTerms(text), [], locale);
  }
  assert.ok(beginnerSources.length >= 5 && beginnerSources.every(s => s.url.startsWith("https://")));
});

test("each of the 24 intensive lessons links to real glossary terms in every language", () => {
  assert.deepEqual(Object.keys(INTENSIVE_GLOSSARY).map(Number), Array.from({length:24}, (_,i)=>i+1));
  assert.deepEqual(intensiveGlossaryIds(0), []);
  for (const locale of LOCALES) {
    const terms = new Set(localizedGlossary(locale).map(g => g.id));
    for (const lesson of localizedLessons(locale)) {
      const ids = intensiveGlossaryIds(lesson.n);
      assert.ok(ids.length > 0);
      assert.equal(new Set(ids).size, ids.length);
      for (const id of ids) assert.ok(terms.has(id), `lesson ${lesson.n}: ${id}`);
    }
  }
});

test("entry point is public, server-rendered, and does not expose quiz or member data", () => {
  const page = readFileSync("src/app/debuter/page.tsx", "utf8");
  assert.doesNotMatch(page, /requireUser|requireAdmin|canUseFeature|createSupabaseAdminClient|\.quiz|use client/);
  assert.match(page, /localizedCourses/);
  assert.match(page, /\/login\?next=/);
  assert.match(page, /\/glossaire#/);
  assert.match(readFileSync("src/app/glossaire/page.tsx", "utf8"), /href="\/debuter"/);
  assert.match(readFileSync("src/app/(member)/learn/page.tsx", "utf8"), /href="\/debuter"/);
  const proxy = readFileSync("src/proxy.ts", "utf8");
  assert.doesNotMatch(proxy, /"\/debuter"/);
});

test("consistency: active ETFs, exposure and partial holdings, PEA from the first payment, no guaranteed market recovery", () => {
  const expected = {
    fr: { active: /ETF actifs?/, first: /premier versement/, overlap: /minimum observé/, loss: /définitive/ },
    en: { active: /active ETF/i, first: /first payment/, overlap: /lower bound/, loss: /permanent/ },
    es: { active: /ETF activos?/, first: /primera aportación/, overlap: /mínimo observado/, loss: /definitivas/ },
  };
  for (const locale of LOCALES) {
    const l = expected[locale];
    const g = new Map(localizedGlossary(locale).map(v => [v.id,v.definition]));
    assert.match(g.get("etf")!, l.active);
    assert.match(g.get("pea")!, l.first);
    assert.match(g.get("overlap")!, l.overlap);
    assert.match(g.get("horizon")!, l.loss);
    assert.match(localizedCourses(locale).find(c=>c.code==="B2")!.summary,l.active);
    assert.match(localizedLessons(locale).find(c=>c.n===15)!.sections[2]!.body,l.active);
  }
});
