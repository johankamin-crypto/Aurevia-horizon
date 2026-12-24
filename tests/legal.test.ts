import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { LOCALES } from "../src/lib/i18n/config.ts";
import { findPrescriptiveTerms } from "../src/lib/domain/compliance.ts";
import { getLegalDoc, LEGAL_ROUTES, type LegalDocId } from "../src/lib/legal/documents.ts";
import { MEDIATOR, PUBLISHER, TECH_LOG_RETENTION_DAYS } from "../src/lib/legal/identity.ts";

const IDS = Object.keys(LEGAL_ROUTES) as LegalDocId[];

test("pages légales : même structure dans les 3 langues", () => {
  for (const id of IDS) {
    const ref = getLegalDoc("fr", id);
    for (const locale of LOCALES) {
      const doc = getLegalDoc(locale, id);
      assert.equal(doc.sections.length, ref.sections.length, `${id}/${locale} : nombre de sections`);
      doc.sections.forEach((s, i) => assert.equal(s.paragraphs.length, ref.sections[i]!.paragraphs.length, `${id}/${locale} : section ${i + 1}`));
    }
  }
});

test("pages légales : identité de l'éditeur présente partout où elle est requise", () => {
  for (const locale of LOCALES) {
    for (const id of ["mentions", "cgv"] as const) {
      const text = JSON.stringify(getLegalDoc(locale, id));
      for (const v of [PUBLISHER.name, PUBLISHER.siret, PUBLISHER.address, PUBLISHER.email]) assert.ok(text.includes(v), `${id}/${locale} : ${v}`);
    }
    assert.ok(JSON.stringify(getLegalDoc(locale, "mentions")).includes(PUBLISHER.vatNumber), `mentions/${locale} : TVA`);
    assert.ok(JSON.stringify(getLegalDoc(locale, "privacy")).includes(PUBLISHER.email), `privacy/${locale} : contact`);
  }
});

test("pages légales : aucun langage prescriptif (fr, en, es)", () => {
  for (const locale of LOCALES) for (const id of IDS) assert.deepEqual(findPrescriptiveTerms(JSON.stringify(getLegalDoc(locale, id))), [], `${id}/${locale}`);
});

test("pages légales : médiateur signalé « à compléter » tant qu'il n'est pas renseigné", () => {
  if (MEDIATOR !== null) return;
  assert.match(JSON.stringify(getLegalDoc("fr", "cgv")), /À COMPLÉTER/);
  assert.match(JSON.stringify(getLegalDoc("en", "cgv")), /TO BE COMPLETED/);
  assert.match(JSON.stringify(getLegalDoc("es", "cgv")), /PENDIENTE/);
});

test("pages légales : durée de conservation alignée sur la purge planifiée", () => {
  const cron = readFileSync("src/app/api/cron/[job]/route.ts", "utf8");
  assert.equal(Number(cron.match(/RETENTION_DAYS = (\d+)/)![1]), TECH_LOG_RETENTION_DAYS);
});

test("pages légales : routes publiques existantes et liées dans le pied de page", () => {
  const footer = readFileSync("src/components/disclaimer.tsx", "utf8");
  const proxy = readFileSync("src/proxy.ts", "utf8");
  for (const route of Object.values(LEGAL_ROUTES)) {
    assert.ok(existsSync(`src/app${route}/page.tsx`), route);
    assert.ok(!proxy.includes(`"${route}"`), `${route} ne doit pas exiger de connexion`);
  }
  for (const key of ["mentions", "cgv", "privacy"]) assert.ok(footer.includes(`LEGAL_ROUTES.${key}`), key);
});

test("pages légales : nom suivi de « EI », formulaire de rétractation, rappel de reconduction, parrainage signalé (fr, en, es)", () => {
  assert.match(PUBLISHER.legalName, / EI$/);
  for (const locale of LOCALES) {
    const all = (id: LegalDocId) => {
      const d = getLegalDoc(locale, id);
      return [d.intro, ...d.sections.flatMap((s) => [s.title, ...s.paragraphs])].join("\n");
    };
    for (const id of Object.keys(LEGAL_ROUTES) as LegalDocId[]) assert.ok(all(id).includes(PUBLISHER.legalName), `${locale}/${id} : nom avec EI`);
    const cgv = all("cgv");
    assert.ok(cgv.includes("R221-1") || /formulaire|form|formulario/i.test(cgv), `${locale} : formulaire de rétractation`);
    assert.ok(cgv.includes("L215-1") && cgv.includes("L215-1-1"), `${locale} : reconduction et confirmation de résiliation`);
    assert.match(cgv, /Publicité|Advertising|Publicidad/, `${locale} : liens de parrainage signalés`);
    assert.match(cgv, /18/, `${locale} : réservé aux majeurs`);
    assert.ok(all("privacy").includes("Anthropic"), `${locale} : sous-traitant du guide IA`);
  }
});

test("paiement : Checkout en euros uniquement (pas de conversion de devise par Stripe)", () => {
  const src = readFileSync("src/app/(member)/account/actions.ts", "utf8");
  assert.match(src, /adaptive_pricing:\s*\{\s*enabled:\s*false\s*\}/);
});

test("CGV : téléphone de l'éditeur dans l'en-tête, même source que les mentions légales (fr, en, es)", () => {
  const src = readFileSync("src/lib/legal/documents.ts", "utf8");
  for (const v of ["phoneFr", "phoneEn", "phoneEs"]) assert.equal((src.match(new RegExp(`\\$\\{${v}\\}`, "g")) ?? []).length, 2, `${v} : mentions + CGV`);
  for (const locale of LOCALES) {
    const intro = getLegalDoc(locale, "cgv").intro;
    assert.ok(PUBLISHER.phone ? intro.includes(PUBLISHER.phone) : /COMPL|PENDIENTE/.test(intro), `${locale} : téléphone dans l'en-tête des CGV`);
  }
});

test("confidentialité : le résumé du journal transmis au guide est décrit en fr / en / es (sans thèses personnelles)", () => {
  const src = readFileSync("src/lib/legal/documents.ts", "utf8");
  assert.match(src, /Résumé du journal par le guide/);
  assert.match(src, /Journal summary by the guide/);
  assert.match(src, /Resumen del diario por la guía/);
  assert.match(src, /sans thèses personnelles ni critères de révision/);
  assert.match(src, /without personal theses or review criteria/);
  assert.match(src, /sin tesis personales ni criterios de revisión/);
});
