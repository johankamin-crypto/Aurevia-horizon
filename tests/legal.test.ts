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
