import { test } from "node:test";
import assert from "node:assert/strict";
import { catalogCacheKey, catalogQuery, parseCatalogFilters } from "../src/lib/assets/catalog-filters.ts";
import { findPrescriptiveTerms } from "../src/lib/domain/compliance.ts";
import {
  parseHoldingLines,
  parseMetricLines,
  parseOverlapLines,
  parseRiskLines,
  readHoldings,
  readMetrics,
  readRisks,
  risksToLines,
} from "../src/lib/assets/content.ts";
import { isValidIsin, parsePublishBlocked, publicationErrorLabels } from "../src/lib/assets/publication.ts";
import { assetFormSchema, toSavePayload } from "../src/lib/assets/admin-schema.ts";
import { formatPct, indicativeEurFromXof } from "../src/lib/domain/money.ts";

test("filtres du catalogue : valeurs inconnues => all, page bornée, clé de cache canonique", () => {
  const f = parseCatalogFilters({ market: "euronext", class: "etf", pea: "yes", horizon: "nimporte", liquidity: ["low", "high"], page: "-3" });
  // Brique 5 : nouveaux filtres ajoutés (absents de l'URL => « all »), anciens filtres inchangés
  assert.deepEqual(f, {
    market: "euronext", class: "etf", pea: "yes", horizon: "all", liquidity: "low",
    replication: "all", distribution: "all", freshness: "all", q: null, page: 1,
  });
  assert.equal(catalogCacheKey(f), "list:m=euronext:c=etf:p=yes:h=all:l=low:r=all:d=all:f=all:pg=1");
  assert.equal(parseCatalogFilters({ page: "9999" }).page, 1);
  assert.equal(catalogQuery(f, 2), "?market=euronext&class=etf&pea=yes&liquidity=low&page=2");
  assert.equal(catalogQuery(parseCatalogFilters({}), 1), "");
  // injection : aucune valeur hors liste ne passe
  assert.equal(parseCatalogFilters({ market: "EU');drop table assets;--" }).market, "all");
});

test("langage prescriptif : détection et absence de faux positifs", () => {
  assert.deepEqual(findPrescriptiveTerms("Un POINT D’ENTRÉE IDÉAL, rendement garanti"), ["point d’entrée idéal", "rendement garanti"]);
  assert.ok(findPrescriptiveTerms("Achetez maintenant").length > 0);
  assert.ok(findPrescriptiveTerms("Une opportunité à saisir").length > 0);
  assert.deepEqual(findPrescriptiveTerms("Les acheteurs institutionnels ont réduit leurs positions ; risque de liquidité."), []);
  assert.deepEqual(findPrescriptiveTerms(null), []);
});

test("contenu JSON : lecture tolérante, jamais de crash", () => {
  assert.deepEqual(readRisks(null), []);
  assert.deepEqual(readRisks(["  ", "Risque A", { title: "B", detail: 3 }, 42, { foo: 1 }]), [
    { title: "Risque A", detail: null },
    { title: "B", detail: "3" },
  ]);
  assert.deepEqual(readMetrics({ items: [{ label: "CA", value: "NaN", status: "bizarre" }, { value: "x" }] }), [
    { label: "CA", value: "NaN", unit: null, status: "pending", as_of: null },
  ]);
  assert.deepEqual(readHoldings([{ name: "X", weight_pct: "abc" }, { name: "Y", weight_pct: 120 }]), [
    { name: "X", weight_pct: null },
    { name: "Y", weight_pct: null },
  ]);
  assert.equal(formatPct("NaN"), "—");
  assert.equal(formatPct(0.2), "0,2 %");
  assert.match(indicativeEurFromXof(655957), /1\s?000,00\s?€/);
});

test("saisie admin par lignes", () => {
  assert.deepEqual(parseRiskLines("Change | Devise hors euro\n\nMarché").items, [
    { title: "Change", detail: "Devise hors euro" },
    { title: "Marché", detail: null },
  ]);
  const m = parseMetricLines("CA | 120 | M USD | verified | 2026-09-30\nMarge | 8 | % | maybe");
  assert.equal(m.items.length, 1);
  assert.match(m.errors[0] ?? "", /ligne 2/);
  assert.match(parseHoldingLines("A | 140").errors[0] ?? "", /0 et 100/);
  assert.match(parseOverlapLines("MSCI | 60").errors[0] ?? "", /date/);
  assert.deepEqual(parseOverlapLines("MSCI | 60,5 % | 2026-11-30").items, [{ benchmark: "MSCI", overlap_pct: 60.5, as_of: "2026-11-30" }]);
  assert.equal(risksToLines(parseRiskLines("A | b\nC").items), "A | b\nC");
});

test("ISIN : clé de contrôle", () => {
  assert.ok(isValidIsin("US0378331005"));
  assert.ok(isValidIsin("FR0000120271"));
  assert.ok(!isValidIsin("US0378331006"));
  assert.ok(!isValidIsin("us0378331005"));
  assert.deepEqual(parsePublishBlocked("AUREVIA_PUBLISH_BLOCKED:source_url,risks_json"), ["source_url", "risks_json"]);
  assert.equal(parsePublishBlocked("autre erreur"), null);
  assert.deepEqual(publicationErrorLabels(["risks_json"]), ["Au moins un risque concret"]);
});

const baseForm = {
  name: "Société Test",
  asset_class: "equity",
  market: "EU",
  currency: "EUR",
  lifecycle_status: "active",
  analysis_horizons: ["long"],
};

test("formulaire admin : cohérence et liste blanche", () => {
  const ok = assetFormSchema.safeParse({
    ...baseForm,
    isin: " fr0000120271 ",
    source_url: "https://example.com/rapport",
    risks_lines: "Marché | baisse possible",
    metrics_lines: "CA | 120 | M€ | verified",
    published_status: "published", // champ interdit : ignoré
  });
  assert.ok(ok.success);
  const payload = toSavePayload(ok.data);
  assert.equal(payload.isin, "FR0000120271");
  assert.ok(!("published_status" in payload));
  assert.deepEqual(payload.risks_json, [{ title: "Marché", detail: "baisse possible" }]);
  assert.deepEqual(payload.key_metrics_json, { items: [{ label: "CA", value: "120", unit: "M€", status: "verified", as_of: null }] });

  const bad = (extra: Record<string, unknown>) => assetFormSchema.safeParse({ ...baseForm, ...extra }).success;
  assert.ok(!bad({ market: "US", currency: "USD", pea_eligible: "on" }), "PEA hors Europe");
  assert.ok(!bad({ asset_class: "brvm", market: "BRVM", currency: "EUR" }), "BRVM hors XOF");
  assert.ok(!bad({ source_url: "http://example.com" }), "http");
  assert.ok(!bad({ dividend_yield_gross_pct: "5", dividend_yield_net_est_pct: "6" }), "net > brut");
  assert.ok(!bad({ last_price: "100" }), "cours sans date");
  assert.ok(!bad({ data_as_of: "2999-01-01" }), "date future");
  assert.ok(!bad({ thesis_summary: "Titre à acheter" }), "langage prescriptif");
  assert.ok(!bad({ isin: "US0378331006" }), "ISIN invalide");
  assert.ok(!bad({ analysis_horizons: ["forever"] }), "horizon inconnu");
});
