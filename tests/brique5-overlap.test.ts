import { test } from "node:test";
import assert from "node:assert/strict";
import { comparePair, computeOverlap, diagnose, normalizeHoldingKey, parseSelection, type EtfComposition } from "../src/lib/overlap/compute.ts";
import { holdingsToLines, parseHoldingLines, readHoldings } from "../src/lib/assets/content.ts";
import { findPrescriptiveTerms } from "../src/lib/domain/compliance.ts";

const NOW = new Date("2026-12-17T10:00:00Z");
const etf = (id: string, holdings: Array<[string, number | null, string?]>, asOf: string | null = "2026-11-30"): EtfComposition => ({
  assetId: id,
  name: `ETF ${id}`,
  isDemo: true,
  asOf,
  holdings: holdings.map(([name, w, isin]) => ({ name, weight_pct: w, ...(isin ? { isin } : {}) })),
});

const FULL_A = etf("a", [["Société A", 20], ["Société B", 15], ["Société C", 15], ["Société D", 10], ["Société E", 10], ["Société F", 10], ["Société G", 10], ["Société H", 10]]);
const FULL_B = etf("b", [["Société A", 25], ["Société B", 25], ["Société I", 20], ["Société J", 15], ["Société K", 15]]);

test("recouvrement = Σ min(poids) sur les positions communes (compositions complètes)", () => {
  const r = computeOverlap([FULL_A, FULL_B], NOW);
  assert.equal(r.status, "available");
  const p = r.pairs[0]!;
  assert.equal(p.overlapPct, 35); // min(20,25) + min(15,25)
  assert.equal(p.commonCount, 2);
  assert.equal(p.isLowerBound, false);
  assert.deepEqual(p.common.map((c) => c.overlapPct), [20, 15]);
  assert.equal(computeOverlap([FULL_A, FULL_A], NOW).pairs[0]!.overlapPct, 100);
});

test("statuts : partiel (top positions), indisponible (pas de composition / pas de date), daté", () => {
  const top3 = etf("t", [["Société A", 4.1], ["Société B", 3.6], ["Société C", 2.9]]);
  const none = etf("n", []);
  const undated = etf("u", [["Société A", 50], ["Société Z", 50]], null);
  const old = etf("o", FULL_B.holdings.map((h) => [h.name, h.weight_pct] as [string, number]), "2026-01-31");

  assert.equal(diagnose(top3, NOW).status, "partial");
  assert.match(diagnose(top3, NOW).reasons.join(), /principales positions sont publiées \(10,6 % du fonds\)/);
  assert.equal(diagnose(none, NOW).status, "unavailable");
  assert.equal(diagnose(undated, NOW).status, "unavailable");
  assert.equal(diagnose(old, NOW).status, "partial");

  const pair = computeOverlap([FULL_A, top3], NOW).pairs[0]!;
  assert.equal(pair.status, "partial");
  assert.equal(pair.isLowerBound, true);
  assert.equal(pair.overlapPct, 10.6); // 4.1 + 3.6 + 2.9 : minimum observé

  const mixed = computeOverlap([FULL_A, FULL_B, none], NOW);
  assert.equal(mixed.status, "partial"); // une paire calculable sur trois
  assert.equal(computeOverlap([FULL_A, none], NOW).status, "unavailable");

  const unavailable = computeOverlap([FULL_A, none], NOW).pairs[0]!;
  assert.equal(unavailable.status, "unavailable");
  assert.equal(unavailable.overlapPct, null); // jamais NaN ni 0 trompeur
});

test("écart de dates > 31 jours entre deux compositions : date à vérifier", () => {
  const later = etf("l", FULL_B.holdings.map((h) => [h.name, h.weight_pct] as [string, number]), "2026-11-30");
  const earlier = etf("e", FULL_A.holdings.map((h) => [h.name, h.weight_pct] as [string, number]), "2026-10-15");
  const p = computeOverlap([earlier, later], NOW).pairs[0]!;
  assert.equal(p.status, "partial");
  assert.match(p.reasons.join(), /dates éloignées/);
});

test("rapprochement par ISIN prioritaire, sinon par nom normalisé (accents, casse, ponctuation)", () => {
  assert.equal(normalizeHoldingKey({ name: "Société Générale", weight_pct: 1 }), normalizeHoldingKey({ name: "  SOCIETE   GENERALE ", weight_pct: 2 }));
  assert.notEqual(normalizeHoldingKey({ name: "Société A", weight_pct: 1 }), normalizeHoldingKey({ name: "Société A", weight_pct: 1, isin: "FR0000120271" }));
  const x = etf("x", [["Nom différent", 40, "FR0000120271"], ["Autre", 60]]);
  const y = etf("y", [["Total", 30, "FR0000120271"], ["Encore autre", 70]]);
  assert.equal(computeOverlap([x, y], NOW).pairs[0]!.overlapPct, 30);
});

test("poids inconnus : statut partiel, poids commun null (pas de NaN)", () => {
  const a = etf("a", [["Société A", null], ["Société B", 50]]);
  const b = etf("b", [["Société A", 30], ["Société B", 40]]);
  const p = comparePair(a, b, diagnose(a, NOW), diagnose(b, NOW));
  assert.equal(p.status, "partial");
  assert.equal(p.overlapPct, 40);
  assert.equal(p.common.find((c) => c.name === "Société A")!.overlapPct, null);
  assert.ok(!JSON.stringify(p).includes("NaN"));
});

test("3 ETF : toutes les paires et positions communes à tous", () => {
  const c = etf("c", [["Société A", 50], ["Société Z", 50]]);
  const r = computeOverlap([FULL_A, FULL_B, c], NOW);
  assert.equal(r.pairs.length, 3);
  assert.deepEqual(r.commonToAll?.map((h) => [h.name, h.overlapPct]), [["Société A", 20]]);
  assert.deepEqual(r.asOfRange, { min: "2026-11-30", max: "2026-11-30" });
});

test("sélection : 2 à 6 ETF, UUID valides, dédoublonnés et triés (clé de cache déterministe)", () => {
  const u = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
  assert.deepEqual(parseSelection([`${u(7)},${u(6)}`, u(6), "pas-un-id", "x');drop"]).ids, [u(6), u(7)]);
  assert.deepEqual(parseSelection(`${u(6)},${u(7)}`).ids, parseSelection(`${u(7)},${u(6)}`).ids);
  const many = parseSelection([1, 2, 3, 4, 5, 6, 7].map(u));
  assert.equal(many.ids.length, 6);
  assert.equal(many.tooMany, true);
  assert.throws(() => computeOverlap([FULL_A], NOW));
});

test("saisie admin des compositions : ISIN facultatif, somme ≤ 100 %, aller-retour", () => {
  const ok = parseHoldingLines("Société A | 20 | fr0000120271\nSociété B | 15");
  assert.deepEqual(ok.errors, []);
  assert.deepEqual(ok.items, [
    { name: "Société A", weight_pct: 20, isin: "FR0000120271" },
    { name: "Société B", weight_pct: 15 },
  ]);
  assert.equal(holdingsToLines(ok.items), "Société A | 20 | FR0000120271\nSociété B | 15");
  assert.deepEqual(readHoldings(JSON.parse(JSON.stringify(ok.items))), ok.items);
  assert.match(parseHoldingLines("A | 60\nB | 50").errors.join(), /supérieure à 100/);
  assert.match(parseHoldingLines("A | 10 | PASUNISIN").errors.join(), /ISIN/);
});

test("conformité : les motifs de statut ne contiennent aucun langage prescriptif", () => {
  const r = computeOverlap([FULL_A, etf("t", [["Société A", 4]], "2026-01-01"), etf("n", [])], NOW);
  const text = JSON.stringify(r);
  assert.deepEqual(findPrescriptiveTerms(text), []);
  assert.doesNotMatch(text, /meilleur|recommand|arbitrage/i);
});
