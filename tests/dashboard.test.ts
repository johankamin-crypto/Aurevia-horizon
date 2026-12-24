/**
 * Tableau de bord : regroupement des versements mensuels déclarés par enveloppe et par devise.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { indicativeEurFromXof, summarizeJournal, type SummaryInputRow } from "../src/lib/dashboard/summary.ts";
import { getMessages } from "../src/lib/i18n/messages/index.ts";
import { PRIVATE_PREFIXES } from "../src/lib/seo.ts";

const row = (p: Partial<SummaryInputRow>): SummaryInputRow => ({
  account_wrapper: "cto",
  monthly_amount: 100,
  monthly_currency: "EUR",
  is_active: true,
  ...p,
});

test("regroupement : jamais de total toutes devises, une ligne par devise", () => {
  const s = summarizeJournal([
    row({ account_wrapper: "cto", monthly_amount: 100, monthly_currency: "EUR" }),
    row({ account_wrapper: "cto", monthly_amount: 50, monthly_currency: "USD" }),
    row({ account_wrapper: "brvm_sgi", monthly_amount: 65595.7, monthly_currency: "XOF" }),
  ]);
  assert.deepEqual(s.byCurrency.map((t) => [t.currency, t.monthly]), [["EUR", 100], ["USD", 50], ["XOF", 65595.7]]);
  const cto = s.wrappers.find((w) => w.wrapper === "cto")!;
  assert.deepEqual(cto.totals.map((t) => t.currency), ["EUR", "USD"]);
  // aucune clé de somme globale
  assert.equal("total" in s, false);
  assert.equal("grandTotal" in s, false);
  for (const t of [...s.byCurrency, ...s.wrappers.flatMap((w) => w.totals)]) {
    assert.equal(Object.keys(t).some((k) => /all|sum|grand/i.test(k)), false);
  }
});

test("regroupement : totaux annuels = 12 × mensuel, sans erreur d'arrondi", () => {
  const s = summarizeJournal([row({ monthly_amount: 0.1 }), row({ monthly_amount: 0.2 }), row({ monthly_amount: "33.33" })]);
  assert.equal(s.byCurrency[0]!.monthly, 33.63);
  assert.equal(s.byCurrency[0]!.annual, 403.56);
});

test("regroupement : PEA toujours en EUR, une ligne PEA hors EUR est écartée", () => {
  const s = summarizeJournal([
    row({ account_wrapper: "pea", monthly_amount: 200, monthly_currency: "EUR" }),
    row({ account_wrapper: "pea", monthly_amount: 999, monthly_currency: "USD" }),
  ]);
  const pea = s.wrappers.find((w) => w.wrapper === "pea")!;
  assert.deepEqual(pea.totals.map((t) => [t.currency, t.monthly]), [["EUR", 200]]);
  assert.equal(s.skippedLines, 1);
  assert.equal(s.activeLines, 1);
});

test("regroupement : repère XOF en euros marqué « indicatif » et jamais ajouté aux euros", () => {
  const s = summarizeJournal([
    row({ account_wrapper: "brvm_sgi", monthly_amount: 655957, monthly_currency: "XOF" }),
    row({ account_wrapper: "pea", monthly_amount: 100, monthly_currency: "EUR" }),
  ]);
  const xof = s.byCurrency.find((t) => t.currency === "XOF")!;
  assert.deepEqual(xof.indicativeEur, { indicative: true, monthly: 1000, annual: 12000 });
  const eur = s.byCurrency.find((t) => t.currency === "EUR")!;
  assert.equal(eur.monthly, 100); // pas 1 100
  assert.equal(eur.indicativeEur, undefined);
  assert.equal(indicativeEurFromXof(65595.7), 100);
});

test("regroupement : ordre PEA, CTO, BRVM, Autre ; lignes archivées et invalides comptées à part", () => {
  const s = summarizeJournal([
    row({ account_wrapper: "other" }),
    row({ account_wrapper: "brvm_sgi", monthly_currency: "XOF", monthly_amount: 10000 }),
    row({ account_wrapper: "pea" }),
    row({ account_wrapper: "cto", is_active: false }),
    row({ monthly_amount: "abc" }),
    row({ monthly_amount: -5 }),
  ]);
  assert.deepEqual(s.wrappers.map((w) => w.wrapper), ["pea", "brvm_sgi", "other"]);
  assert.equal(s.activeLines, 3);
  assert.equal(s.archivedLines, 1);
  assert.equal(s.skippedLines, 2);
});

test("regroupement : journal vide → aucune enveloppe, aucun total", () => {
  assert.deepEqual(summarizeJournal([]), { wrappers: [], byCurrency: [], activeLines: 0, archivedLines: 0, skippedLines: 0 });
});

test("tableau de bord : « Versements mensuels déclarés », jamais « Valeur » ni « Patrimoine »", () => {
  for (const locale of ["fr", "en", "es"] as const) {
    const D = getMessages(locale).dashboard;
    const all = JSON.stringify(D).toLowerCase();
    assert.doesNotMatch(all, /valeur|patrimoine|portfolio value|net worth|wealth|patrimonio|valor de/);
    assert.deepEqual(Object.keys(D.wrapperShort), ["pea", "cto", "brvm_sgi", "other"]);
  }
  assert.match(getMessages("fr").dashboard.contributionsTitle, /Versements mensuels déclarés/);
  assert.deepEqual(Object.values(getMessages("fr").dashboard.wrapperShort), ["PEA", "CTO", "BRVM", "Autre"]);
});

test("tableau de bord : page privée, accueil nominatif, alertes sans colonnes internes", () => {
  assert.ok((PRIVATE_PREFIXES as readonly string[]).includes("/dashboard"));
  const page = readFileSync("src/app/(member)/dashboard/page.tsx", "utf8");
  const data = readFileSync("src/lib/dashboard/queries.ts", "utf8");
  assert.match(page, /display_name/);
  assert.match(data, /from\("alerts_log"\)/);
  assert.doesNotMatch(data, /last_error|provider_message_id|select\("\*"\)/);
  assert.doesNotMatch(data + page, /createSupabaseAdminClient/);
  assert.doesNotMatch(data, /personal_thesis/);
  const home = readFileSync("src/app/page.tsx", "utf8");
  assert.match(home, /"\/dashboard"/);
});

test("connexion : toute la zone membre ramène à la page demandée (proxy), défaut = /dashboard", () => {
  const proxy = readFileSync("src/proxy.ts", "utf8");
  for (const p of ["/dashboard", "/formation", "/guide", "/immobilier", "/questionnaire"]) assert.match(proxy, new RegExp(`"${p}"`));
  assert.match(readFileSync("src/lib/auth/session.ts", "utf8"), /requireUser\(nextPath = "\/dashboard"\)/);
  assert.match(readFileSync("src/lib/safe-redirect.ts", "utf8"), /fallback = "\/dashboard"/);
});
