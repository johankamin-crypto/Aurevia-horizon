import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fmt, isLocale, LOCALES, parseAcceptLanguage, plural, resolveLocale, type Locale } from "../src/lib/i18n/config.ts";
import { getMessages, NAMESPACE_KEYS, namespaceTriple } from "../src/lib/i18n/messages/index.ts";
import { knownPhrases, translatePhrase } from "../src/lib/i18n/phrases.ts";
import { COURSES, EXPRESS_QUESTION_IDS } from "../src/lib/learn/courses.data.ts";
import { GLOSSARY } from "../src/lib/learn/glossary.data.ts";
import { COURSES_EN, BLOCKS_EN } from "../src/lib/learn/i18n/courses.en.ts";
import { COURSES_ES, BLOCKS_ES } from "../src/lib/learn/i18n/courses.es.ts";
import { GLOSSARY_EN, GLOSSARY_ES } from "../src/lib/learn/i18n/glossary.i18n.ts";
import { localizedBlocks, localizedCourses, localizedGlossary } from "../src/lib/learn/localize.ts";
import { courseByCode, expressQuestions, expressSuggestions, grade, toPublic } from "../src/lib/learn/grading.ts";
import { findPrescriptiveTerms } from "../src/lib/domain/compliance.ts";
import { DISCLAIMERS, renderAssetEvent, renderDailyBrief, renderMonthlyDigest, renderWelcome, type DigestLine } from "../src/lib/alerts/templates.ts";
import { EMAIL_TEXT } from "../src/lib/alerts/email-i18n.ts";
import { unsubscribeUrls } from "../src/lib/alerts/unsubscribe.ts";
import { formatMoney, formatPct } from "../src/lib/domain/money.ts";
import { formatPeriodMonth } from "../src/lib/domain/dates.ts";
import { normalizeAmountInput, journalEntrySchema } from "../src/lib/domain/schemas.ts";

// ------------------------------------------------------------------ utilitaires
type Tree = string | readonly Tree[] | { [k: string]: Tree };

/** Toutes les feuilles texte d'un arbre de messages, avec leur chemin. */
function leaves(tree: unknown, path = ""): Array<[string, string]> {
  if (typeof tree === "string") return [[path, tree]];
  if (Array.isArray(tree)) return tree.flatMap((v, i) => leaves(v, `${path}[${i}]`));
  if (tree && typeof tree === "object") return Object.entries(tree).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
  return [];
}

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

/** Phrases qui citent les termes injonctifs POUR LES NIER (mentions légales) — exclues du contrôle en français uniquement. */
const FR_NEGATING_DISCLAIMERS = new Set([
  "common.disclaimer.banner",
  "common.learningDisclaimer.text",
  "assets.detail.footer",
  "assets.overlap.descriptive",
]);

// ------------------------------------------------------------------ résolution de la langue

test("résolution : profil > cookie > Accept-Language > fr", () => {
  assert.deepEqual(resolveLocale({ profileLocale: "es", cookie: "en", acceptLanguage: "fr" }), { locale: "es", source: "profile" });
  assert.deepEqual(resolveLocale({ profileLocale: null, cookie: "en", acceptLanguage: "es" }), { locale: "en", source: "cookie" });
  assert.deepEqual(resolveLocale({ profileLocale: null, cookie: null, acceptLanguage: "es-ES,es;q=0.9" }), { locale: "es", source: "header" });
  assert.deepEqual(resolveLocale({}), { locale: "fr", source: "default" });
  // Valeurs invalides ignorées à chaque étage (jamais d'erreur, jamais de langue inconnue)
  assert.deepEqual(resolveLocale({ profileLocale: "de", cookie: "<script>", acceptLanguage: "zh-CN" }), { locale: "fr", source: "default" });
});

test("Accept-Language : pondérations, sous-étiquettes, entêtes invalides", () => {
  assert.equal(parseAcceptLanguage("de-DE,de;q=0.9,en;q=0.8,fr;q=0.7"), "en");
  assert.equal(parseAcceptLanguage("fr;q=0.2, es;q=0.9"), "es");
  assert.equal(parseAcceptLanguage("en-US"), "en");
  assert.equal(parseAcceptLanguage("es;q=0"), null);
  assert.equal(parseAcceptLanguage("*"), null);
  assert.equal(parseAcceptLanguage(""), null);
  assert.equal(parseAcceptLanguage("en".padEnd(600, ",")), null);
  assert.ok(isLocale("fr") && isLocale("en") && isLocale("es") && !isLocale("FR") && !isLocale("pt"));
});

test("fmt et plural : variables absentes visibles, règle fr (0 et 1 au singulier)", () => {
  assert.equal(fmt("{n} ligne(s) — {x}", { n: 2 }), "2 ligne(s) — {x}");
  assert.equal(plural("fr", 0, "{n} ligne", "{n} lignes"), "0 ligne");
  assert.equal(plural("en", 0, "{n} line", "{n} lines"), "0 lines");
  assert.equal(plural("es", 1, "{n} línea", "{n} líneas"), "1 línea");
});

// ------------------------------------------------------------------ complétude des dictionnaires

test("dictionnaires : mêmes clés, mêmes tableaux, mêmes variables, aucun texte vide en fr/en/es", () => {
  for (const ns of NAMESPACE_KEYS) {
    const triple = namespaceTriple(ns) as Record<Locale, unknown>;
    const fr = new Map(leaves(triple.fr));
    for (const locale of ["en", "es"] as const) {
      const other = new Map(leaves(triple[locale]));
      assert.deepEqual([...other.keys()].sort(), [...fr.keys()].sort(), `${ns} : clés ${locale}`);
      for (const [key, value] of other) {
        assert.ok(value.trim().length > 0, `${ns}.${key} vide en ${locale}`);
        assert.deepEqual(placeholders(value), placeholders(fr.get(key)!), `${ns}.${key} : variables ${locale}`);
      }
    }
    for (const [key, value] of fr) assert.ok(value.trim().length > 0, `${ns}.${key} vide en fr`);
  }
});

test("dictionnaires : aucun terme injonctif dans les 3 langues (mentions légales exclues en fr seulement)", () => {
  for (const locale of LOCALES) {
    const messages = getMessages(locale);
    for (const [key, value] of leaves(messages)) {
      if (locale === "fr" && FR_NEGATING_DISCLAIMERS.has(key)) continue;
      assert.deepEqual(findPrescriptiveTerms(value), [], `${locale} ${key} : « ${value} »`);
    }
  }
});

test("dictionnaires : libellés d'énumération couvrant toutes les valeurs, acronymes conservés", () => {
  for (const locale of LOCALES) {
    const L = getMessages(locale).labels;
    assert.equal(Object.keys(L.subscriptionStatus).length, 9);
    // Offre unique : un seul libellé d'abonnement, traduit dans chaque langue
    assert.ok(L.tier.investor.trim());
    assert.equal(L.tier.investor, L.tier.pro);
    assert.match(L.wrapper.pea, /^PEA/);
    assert.match(L.wrapper.brvm_sgi, /SGI.*BRVM/);
    assert.match(getMessages(locale).common.disclaimer.footer1, /1 EUR = 655[.,]957 XOF/);
  }
});

// ------------------------------------------------------------------ cours, quiz, glossaire

test("8 cours : texte complet en en et es pour chaque cours, question et option", () => {
  for (const [locale, tr] of [["en", COURSES_EN], ["es", COURSES_ES]] as const) {
    assert.deepEqual(Object.keys(tr).sort(), COURSES.map((c) => c.code).sort(), `codes ${locale}`);
    for (const c of COURSES) {
      const t = tr[c.code];
      assert.ok(t.title.trim() && t.summary.trim(), `${c.code} ${locale}`);
      assert.equal(t.keyPoints.length, c.keyPoints.length, `${c.code} points clés ${locale}`);
      assert.equal(t.limits.length, c.limits.length, `${c.code} limites ${locale}`);
      assert.equal(t.sourceLabels.length, c.sources.length, `${c.code} sources ${locale}`);
      assert.deepEqual(Object.keys(t.quiz).sort(), c.quiz.map((q) => q.id).sort(), `${c.code} questions ${locale}`);
      for (const q of c.quiz) {
        const qt = t.quiz[q.id]!;
        assert.ok(qt.prompt.trim() && qt.explanation.trim(), `${q.id} ${locale}`);
        assert.deepEqual(Object.keys(qt.options).sort(), q.options.map((o) => o.id).sort(), `${q.id} options ${locale}`);
        for (const label of Object.values(qt.options)) assert.ok(label.trim(), `${q.id} option vide ${locale}`);
      }
    }
  }
  for (const blocks of [BLOCKS_EN, BLOCKS_ES]) assert.deepEqual(Object.keys(blocks).sort(), ["0", "A", "B", "C"]);
});

test("traduction : la structure et la correction ne changent jamais (mêmes ids, même bonne réponse)", () => {
  for (const locale of LOCALES) {
    const courses = localizedCourses(locale);
    assert.equal(courses.length, 8);
    courses.forEach((c, i) => {
      const src = COURSES[i]!;
      assert.equal(c.code, src.code);
      assert.equal(c.slug, src.slug);
      assert.deepEqual(c.sources.map((s) => s.url), src.sources.map((s) => s.url));
      c.quiz.forEach((q, j) => {
        assert.equal(q.correct, src.quiz[j]!.correct);
        assert.deepEqual(q.options.map((o) => o.id), src.quiz[j]!.options.map((o) => o.id));
      });
    });
    // Même copie de réponses => même score, quelle que soit la langue
    const c = courseByCode("B2", locale)!;
    assert.equal(grade(c.quiz, { "B2-q1": "b", "B2-q2": "b", "B2-q3": "a" }).score, 3);
    assert.equal(expressQuestions(locale).length, EXPRESS_QUESTION_IDS.length);
  }
  assert.notEqual(courseByCode("A1", "en")!.title, courseByCode("A1", "fr")!.title);
  assert.equal(courseByCode("A1", "es")!.quiz[0].prompt, "¿En qué divisa cotizan las acciones en el NYSE?");
});

test("quiz : aucune bonne réponse ni explication envoyée au navigateur avant correction, dans les 3 langues", () => {
  for (const locale of LOCALES) {
    for (const c of localizedCourses(locale)) {
      for (const q of c.quiz) {
        const pub = toPublic(q) as unknown as Record<string, unknown>;
        assert.deepEqual(Object.keys(pub).sort(), ["id", "options", "prompt"]);
        assert.ok(!JSON.stringify(pub).includes(q.explanation));
      }
    }
  }
});

test("quiz express : suggestions dans la langue du membre", () => {
  const results = grade(
    expressQuestions("es").map((x) => x.question),
    {},
  ).results;
  const titles = expressSuggestions(results, "es").map((s) => s.title);
  assert.ok(titles.every((t) => t.startsWith("Bloque")), titles.join());
  assert.equal(localizedBlocks("en")[3]!.title, "Block C — BRVM and West Africa");
});

test("glossaire : mêmes termes en fr, en et es, mêmes identifiants, définitions non vides", () => {
  const ids = GLOSSARY.map((g) => g.id).sort();
  for (const tr of [GLOSSARY_EN, GLOSSARY_ES]) assert.deepEqual(Object.keys(tr).sort(), ids);
  for (const locale of LOCALES) {
    const g = localizedGlossary(locale);
    assert.equal(g.length, GLOSSARY.length);
    for (const e of g) assert.ok(e.term.trim() && e.definition.trim(), `${locale} ${e.id}`);
  }
});

test("acronymes techniques conservés dans chaque traduction (PEA, BRVM, XOF, TER, T+2, ISIN, SGI, IRVM)", () => {
  const ACR = ["PEA", "BRVM", "XOF", "TER", "T+2", "T+1", "ISIN", "SGI", "IRVM", "EDGAR"];
  const allText = (locale: Locale) =>
    localizedCourses(locale)
      .map((c) => [c.title, c.summary, ...c.keyPoints, ...c.limits, ...c.quiz.flatMap((q) => [q.prompt, q.explanation, ...q.options.map((o) => o.label)])].join(" "))
      .concat(localizedGlossary(locale).map((g) => `${g.term} ${g.definition}`));
  const fr = allText("fr");
  for (const locale of ["en", "es"] as const) {
    const other = allText(locale);
    fr.forEach((text, i) => {
      for (const a of ACR) if (text.includes(a)) assert.ok(other[i]!.includes(a), `${locale} élément ${i} : ${a} manquant`);
    });
  }
});

test("contenu pédagogique : aucun terme injonctif dans les 3 langues", () => {
  for (const locale of LOCALES) {
    for (const c of localizedCourses(locale)) {
      const text = [c.title, c.summary, ...c.keyPoints, ...c.limits, ...c.quiz.flatMap((q) => [q.prompt, q.explanation, ...q.options.map((o) => o.label)])];
      for (const s of text) assert.deepEqual(findPrescriptiveTerms(s), [], `${locale} ${c.code} : ${s}`);
    }
    for (const g of localizedGlossary(locale)) assert.deepEqual(findPrescriptiveTerms(`${g.term} ${g.definition}`), [], `${locale} ${g.id}`);
  }
});

test("conversions et réglementation : toujours signalées comme indicatives dans les 3 langues", () => {
  const xof = { fr: /indicatif/, en: /indicative/, es: /indicativ/ } as const;
  for (const locale of LOCALES) {
    const g = localizedGlossary(locale).find((e) => e.id === "xof")!;
    assert.match(g.definition, /1 EUR = 655[.,]957 XOF/);
    assert.match(g.definition, xof[locale]);
    const t2 = localizedGlossary(locale).find((e) => e.id === "reglement_t2")!;
    assert.match(t2.definition, /2027/);
    assert.match(t2.definition, /T\+1/);
    const irvm = localizedGlossary(locale).find((e) => e.id === "irvm")!;
    assert.match(irvm.definition, { fr: /non contractuelle/, en: /non-contractual/, es: /no contractual/ }[locale]);
  }
});

// ------------------------------------------------------------------ e-mails

const ctx = (locale?: string) => ({ appUrl: "https://app.example.com", unsubscribeUrl: "https://app.example.com/desabonnement?u=x", locale });
const LINES: DigestLine[] = [
  { entryId: "1", assetName: "ETF Monde", isDemo: true, wrapper: "pea", horizon: "long", amount: 150.5, currency: "EUR", investmentDate: "2027-01-05" },
  { entryId: "2", assetName: "Action US", isDemo: false, wrapper: "cto", horizon: "medium", amount: 100, currency: "USD", investmentDate: "2027-01-06" },
  { entryId: "3", assetName: "BRVM X", isDemo: false, wrapper: "brvm_sgi", horizon: "long", amount: 50000, currency: "XOF", investmentDate: "2027-01-07" },
];
const EVENTS = [{ assetName: "ETF Monde", event: "lifecycle_change", from: "active", to: "suspended", at: "2027-01-02T10:00:00Z" }];

function allEmails(locale?: string) {
  return [
    renderWelcome("full", ctx(locale)),
    renderWelcome("express", ctx(locale)),
    renderWelcome("direct", ctx(locale)),
    renderMonthlyDigest({ anchorDate: "2027-01-05", timezone: "Europe/Paris", lines: LINES, events: EVENTS }, ctx(locale)),
    renderDailyBrief({ localDate: "2027-01-04", timezone: "Africa/Abidjan", lines: LINES, events: [] }, ctx(locale)),
    renderAssetEvent({ ...EVENTS[0]!, assetId: "a1" }, ctx(locale)),
  ];
}

test("e-mails : langue du membre, attribut lang, mention légale et aucun terme injonctif", () => {
  const subjects = { fr: /Bienvenue/, en: /Welcome/, es: /Bienvenido/ } as const;
  for (const locale of LOCALES) {
    const mails = allEmails(locale);
    assert.match(mails[0]!.subject, subjects[locale]);
    for (const m of mails) {
      assert.match(m.html, new RegExp(`<html lang="${locale}">`));
      assert.ok(m.text.includes(DISCLAIMERS[locale]));
      assert.deepEqual(findPrescriptiveTerms(`${m.subject}\n${m.text.replace(DISCLAIMERS[locale], "")}`), [], `${locale} ${m.subject}`);
    }
  }
  assert.match(allEmails("en")[5]!.text, /Active → Suspended/);
  assert.match(allEmails("es")[5]!.text, /Activo → Suspendido/);
});

test("e-mails : totaux par devise jamais additionnés, dans les 3 langues", () => {
  const noSum = { fr: /jamais additionnées/, en: /never added together/, es: /nunca se suman/ } as const;
  for (const locale of LOCALES) {
    const digest = allEmails(locale)[3]!;
    assert.match(digest.text, noSum[locale]);
    assert.doesNotMatch(digest.text, /50[\s.,\u202F\u00A0]?250|50[\s.,\u202F\u00A0]?350/);
    assert.ok(digest.text.includes(formatMoney(150.5, "EUR", locale)));
    assert.ok(digest.text.includes(formatMoney(50000, "XOF", locale)));
  }
});

test("e-mails : langue absente ou inconnue => repli propre en français", () => {
  for (const bad of [undefined, null, "", "de", "EN"]) {
    const m = renderWelcome("full", ctx(bad as string | undefined));
    assert.equal(m.subject, "Bienvenue sur Aurevia Horizon");
    assert.match(m.html, /<html lang="fr">/);
  }
});

test("désabonnement : la langue suit le lien sans entrer dans le jeton", () => {
  const user = "11111111-1111-4111-8111-111111111111";
  const secret = "s".repeat(40);
  const en = unsubscribeUrls("https://a.b", user, secret, "en");
  const fr = unsubscribeUrls("https://a.b", user, secret);
  assert.match(en.page, /&l=en$/);
  assert.equal(en.page.replace("&l=en", ""), fr.page);
  assert.doesNotMatch(unsubscribeUrls("https://a.b", user, secret, "xx\"><script>").page, /script/);
});

// ------------------------------------------------------------------ messages serveur

test("messages serveur (actions, validation, erreurs base) : tous traduits en en et es", () => {
  const files = [
    "src/app/(member)/journal/actions.ts",
    "src/app/(member)/account/actions.ts",
    "src/app/(member)/learn/actions.ts",
    "src/app/actions/reports.ts",
    "src/app/login/actions.ts",
    "src/lib/domain/schemas.ts",
  ];
  const literals = new Set<string>();
  for (const f of files) {
    const src = readFileSync(f, "utf8");
    for (const m of src.matchAll(/message: "([^"]+)"/g)) literals.add(m[1]!);
    for (const m of src.matchAll(/["']([A-ZÉ][^"'\n]{4,}[.)]?)["']\)/g)) if (/[a-zé]/.test(m[1]!) && !m[1]!.startsWith("AUREVIA")) literals.add(m[1]!);
    for (const m of src.matchAll(/\? "([A-Z][^"]+\.)"/g)) literals.add(m[1]!);
  }
  const plan = readFileSync("src/app/(member)/journal/actions.ts", "utf8").match(/PLAN_MESSAGE =\s*"([^"]+)"/)![1]!;
  literals.add(plan);
  const errors = readFileSync("src/lib/db/errors.ts", "utf8");
  const memberErrors = [...errors.matchAll(/\], "([^"]+)"\]/g)].map((m) => m[1]!).filter((m) => !/ISIN|ticker|cours et sa date|BRVM est cotée|ETF du catalogue|marché européen|rendement net estimé|statut n'est pas/i.test(m));
  for (const m of memberErrors) literals.add(m);
  for (const g of ["Action non autorisée.", "Cet élément existe déjà.", "Certaines valeurs sont invalides.", "Une erreur technique est survenue. Réessayez dans un instant."]) literals.add(g);

  assert.ok(literals.size > 40, `extraction trop faible (${literals.size})`);
  const known = new Set(knownPhrases());
  for (const lit of literals) {
    if (lit.includes("${")) continue; // messages paramétrés : couverts par les motifs ci-dessous
    for (const locale of ["en", "es"] as const) {
      assert.ok(known.has(lit) || translatePhrase(lit, locale) !== lit, `non traduit (${locale}) : « ${lit} »`);
    }
  }
  assert.equal(translatePhrase("2000 caractères maximum", "en"), "2000 characters maximum");
  assert.equal(translatePhrase("Répondez aux 4 questions avant de valider.", "es"), "Responda a las 4 preguntas antes de enviar.");
  assert.equal(translatePhrase("Composition datée de plus de 120 jours", "en"), "Composition dated more than 120 days ago");
  assert.equal(translatePhrase("Seules les principales positions sont publiées (10,6 % du fonds)", "es"), "Solo se publican las principales posiciones (10,6 % del fondo)");
  assert.equal(translatePhrase("Message inconnu", "en"), "Message inconnu", "inconnu : affiché tel quel");
  assert.equal(translatePhrase("Ligne mise à jour.", "fr"), "Ligne mise à jour.");
  assert.equal(translatePhrase(undefined, "es"), "");
  for (const p of knownPhrases()) for (const locale of ["en", "es"] as const) assert.deepEqual(findPrescriptiveTerms(translatePhrase(p, locale)), [], p);
});

// ------------------------------------------------------------------ formats

test("formats : montants, pourcentages et mois selon la langue, sans NaN", () => {
  assert.match(formatMoney(1250.5, "EUR", "fr"), /1\s?250,50\s?€/);
  assert.match(formatMoney(1250.5, "EUR", "en"), /€1,250\.50/);
  assert.match(formatMoney(1250.5, "EUR", "es"), /1\.?250,50\s?€/);
  assert.match(formatMoney(50000, "XOF", "en"), /50,000/);
  assert.equal(formatPct(0.2, "en"), "0.2%");
  assert.equal(formatPct(0.2, "fr"), "0,2 %");
  assert.equal(formatMoney("abc", "EUR", "es"), "—");
  assert.equal(formatPeriodMonth("2027-03-01", "en"), "March 2027");
  assert.equal(formatPeriodMonth("2027-03-01", "es"), "marzo de 2027");
  assert.equal(formatPeriodMonth("2027-03-01"), "mars 2027");
});

test("saisie des montants selon les usages fr / en / es, cas ambigus refusés", () => {
  assert.equal(normalizeAmountInput("1 250,50"), "1250.50");
  assert.equal(normalizeAmountInput("1,250.50"), "1250.50");
  assert.equal(normalizeAmountInput("1.250,50"), "1250.50");
  assert.equal(normalizeAmountInput("150"), "150");
  assert.equal(normalizeAmountInput("150,5"), "150.5");
  assert.equal(normalizeAmountInput("150.5"), "150.5");
  assert.equal(normalizeAmountInput("1.000.000"), "1000000");
  const base = { asset_id: "11111111-1111-4111-8111-111111111111", account_wrapper: "cto", horizon: "long", monthly_currency: "USD", investment_day_of_month: "5" };
  assert.equal(journalEntrySchema.safeParse({ ...base, monthly_amount: "1,250.50" }).data?.monthly_amount, 1250.5);
  assert.equal(journalEntrySchema.safeParse({ ...base, monthly_amount: "1.250,50" }).data?.monthly_amount, 1250.5);
  assert.equal(journalEntrySchema.safeParse({ ...base, monthly_amount: "1.250" }).success, false, "ambigu : refusé, jamais lu 1,25");
});

// ------------------------------------------------------------------ branchement

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

test("interface membre : aucun texte français codé en dur dans les pages et composants traduits", () => {
  const files = walk("src/app")
    .concat(walk("src/components"))
    .filter((f) => f.endsWith(".tsx") && !f.includes(`${join("src", "app", "admin")}`));
  // Nœud texte JSX contenant un mot accentué français typique
  const frText = />\s*([^<>{}]*\b(?:é|è|à|ù|ç|ê)[^<>{}]*)\s*</;
  for (const f of files) {
    // Le nom de marque « Aurevia » n'est pas traduit
    const src = readFileSync(f, "utf8").replace(/\{\/\*[\s\S]*?\*\/\}/g, "").replace(/Aurevia/g, "");
    const m = frText.exec(src);
    assert.equal(m, null, `${f} : texte en dur « ${m?.[1]?.trim()} »`);
  }
});

test("sélecteur et préférences : branchés sur le serveur (liste blanche, cookie, profil)", () => {
  const action = readFileSync("src/app/actions/locale.ts", "utf8");
  assert.match(action, /isLocale\(locale\)/);
  assert.match(action, /httpOnly: true/);
  assert.match(action, /update\(\{ locale \}\)/);
  assert.match(action, /safeNextPath/);
  assert.match(readFileSync("src/app/layout.tsx", "utf8"), /<html lang=\{locale\}[ >]/);
  assert.match(readFileSync("src/app/(member)/account/page.tsx", "utf8"), /<LocaleSwitcher variant="settings" \/>/);
  assert.match(readFileSync("src/lib/auth/session.ts", "utf8"), /email_suppression_reason, locale"/);
  const mig = readFileSync("supabase/migrations/20261222014847_step7_i18n.sql", "utf8");
  assert.match(mig, /check \(locale in \('fr', 'en', 'es'\)\)/);
  assert.match(mig, /grant update \(locale\) on public\.profiles to authenticated/);
  assert.doesNotMatch(mig, /create table/i);
  assert.doesNotMatch(mig, /(create|drop|alter) policy/i);
});

test("e-mails : textes complets dans les 3 langues", () => {
  const fr = leaves(EMAIL_TEXT.fr).map(([k]) => k).sort();
  for (const locale of ["en", "es"] as const) {
    assert.deepEqual(leaves(EMAIL_TEXT[locale]).map(([k]) => k).sort(), fr);
    for (const [k, v] of leaves(EMAIL_TEXT[locale])) {
      assert.deepEqual(placeholders(v), placeholders(leaves(EMAIL_TEXT.fr).find(([kk]) => kk === k)![1]), `${locale} ${k}`);
    }
  }
});
