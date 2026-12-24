import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { absoluteUrl, isIndexableHost, metaDescription, PRIVATE_PREFIXES, PUBLIC_PATHS } from "../src/lib/seo.ts";
import { LOCALES } from "../src/lib/i18n/config.ts";
import { findPrescriptiveTerms } from "../src/lib/domain/compliance.ts";
import { common } from "../src/lib/i18n/messages/common.ts";

test("référencement : jamais d'indexation hors domaine définitif en https", () => {
  for (const url of ["https://aurevia-horizon.vercel.app", "http://localhost:3000", "https://preview-x.vercel.app", "http://horizon.aureviabuild.fr", "https://127.0.0.1", "pas une url"]) {
    assert.equal(isIndexableHost(url), false, url);
  }
  assert.equal(isIndexableHost("https://horizon.aureviabuild.fr"), true);
  assert.equal(absoluteUrl("https://horizon.aureviabuild.fr", "/cgv"), "https://horizon.aureviabuild.fr/cgv");
});

test("référencement : pages publiques et espaces privés ne se recouvrent pas", () => {
  for (const p of PUBLIC_PATHS as readonly string[]) assert.ok(!(PRIVATE_PREFIXES as readonly string[]).some((x) => p === x || p.startsWith(`${x}/`)), p);
  const member = readFileSync("src/app/(member)/layout.tsx", "utf8");
  assert.match(member, /robots: \{ index: false, follow: false \}/, "espace membre en noindex");
  assert.match(readFileSync("src/app/admin/layout.tsx", "utf8"), /robots: \{ index: false/);
  assert.match(readFileSync("src/app/layout.tsx", "utf8"), /isIndexableHost\(publicEnv\.appUrl\)/);
});

test("référencement : titres et descriptions d'accueil présents, longueurs raisonnables, sans langage injonctif (fr, en, es)", () => {
  for (const locale of LOCALES) {
    const M = common[locale].meta;
    assert.ok(M.homeTitle.length >= 30 && M.homeTitle.length <= 75, `${locale} : titre ${M.homeTitle.length} car.`);
    assert.ok(M.homeDescription.length >= 110 && M.homeDescription.length <= 160, `${locale} : description ${M.homeDescription.length} car.`);
    assert.deepEqual(findPrescriptiveTerms(`${M.homeTitle} ${M.homeDescription} ${M.ogAlt} ${M.ogTagline} ${M.ogText}`), [], locale);
  }
});

test("référencement : description coupée proprement à 160 caractères", () => {
  assert.equal(metaDescription("Court."), "Court.");
  const long = "Les présentes conditions s'appliquent à toute utilisation d'Aurevia Horizon et à toute souscription d'une offre payante auprès de l'éditeur, entrepreneur individuel, avec un texte encore plus long.";
  const d = metaDescription(long);
  assert.ok(d.length <= 160 && d.endsWith("…") && !d.includes("  "), d);
});

test("référencement : chaque page publique répète l'image d'aperçu (sinon elle disparaît)", () => {
  for (const f of ["src/app/page.tsx", "src/app/glossaire/page.tsx", "src/components/legal-page.tsx"]) {
    const src = readFileSync(f, "utf8");
    assert.match(src, /pageSocial\(/, f);
    assert.doesNotMatch(src, /openGraph: \{/, `${f} : openGraph défini sans image`);
  }
});

test("parcours visiteur : « Commencer » et « Voir l'offre » ouvrent la création de compte en premier", () => {
  const home = readFileSync("src/app/page.tsx", "utf8");
  assert.match(home, /"\/login\?next=%2Flearn&signup=1"/);
  assert.match(home, /"\/login\?next=%2Fupgrade&signup=1"/);
  assert.match(home, /href=\{upgradeHref\}/);
  const page = readFileSync("src/app/login/page.tsx", "utf8");
  assert.match(page, /signupFirst \? t\.common\.login\.signupTitle/);
  const form = readFileSync("src/app/login/login-form.tsx", "utf8");
  assert.match(form, /startWithSignup \?/);
  assert.match(form, /L\.haveAccount/);
});

test("mobile : zoom laissé libre (accessibilité)", () => {
  const layout = readFileSync("src/app/layout.tsx", "utf8");
  assert.match(layout, /export const viewport/);
  assert.doesNotMatch(layout, /maximumScale|userScalable/);
});

test("parcours visiteur : le glossaire public mène aussi à la création de compte", () => {
  const src = readFileSync("src/app/glossaire/page.tsx", "utf8");
  assert.match(src, /"\/login\?next=%2Flearn&signup=1"/);
  assert.match(src, /href=\{learnHref\}/);
});
