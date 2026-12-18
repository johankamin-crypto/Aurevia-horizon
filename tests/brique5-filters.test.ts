import { test } from "node:test";
import assert from "node:assert/strict";
import {
  catalogCacheKey,
  catalogQuery,
  freshnessBounds,
  hasActiveFilters,
  isCacheable,
  parseCatalogFilters,
  sanitizeQuery,
} from "../src/lib/assets/catalog-filters.ts";
import { hasLineFilters, journalExtraParams, parseJournalFilters, totalsParams } from "../src/lib/journal/filters.ts";

test("catalogue : compatibilité des anciennes URL (Brique 2)", () => {
  const f = parseCatalogFilters({ market: "brvm", liquidity: "low", page: "2" });
  assert.equal(f.market, "brvm");
  assert.equal(f.replication, "all");
  assert.equal(f.q, null);
  assert.equal(catalogQuery(f, 2), "?market=brvm&liquidity=low&page=2");
});

test("catalogue : nouveaux filtres en liste fermée, clé de cache canonique", () => {
  const f = parseCatalogFilters({ replication: "synthetic", distribution: "accumulating", freshness: "90d", pea: "yes" });
  assert.equal(catalogCacheKey(f), "list:m=all:c=all:p=yes:h=all:l=all:r=synthetic:d=accumulating:f=90d:pg=1");
  assert.equal(parseCatalogFilters({ replication: "magique", freshness: "1an" }).replication, "all");
  assert.equal(parseCatalogFilters({ freshness: "1an" }).freshness, "all");
  assert.ok(hasActiveFilters(f));
  assert.ok(!hasActiveFilters(parseCatalogFilters({})));
});

test("recherche texte : nettoyée, bornée, jamais mise en cache", () => {
  assert.equal(sanitizeQuery("  ETF   Monde  "), "ETF Monde");
  assert.equal(sanitizeQuery('name.ilike.*x*,isin.eq.(1)"'), "name.ilike. x isin.eq. 1");
  assert.equal(sanitizeQuery("a"), null); // trop court
  assert.equal(sanitizeQuery("Société Générale-SA"), "Société Générale-SA");
  assert.equal(sanitizeQuery("x".repeat(80))?.length, 40);
  for (const bad of [",", "(", ")", '"', "*", "'", "%", "\\"]) {
    assert.ok(!(sanitizeQuery(`ab${bad}cd`) ?? "").includes(bad), `caractère ${bad}`);
  }
  const f = parseCatalogFilters({ q: "fr0000" });
  assert.equal(isCacheable(f), false);
  assert.equal(isCacheable(parseCatalogFilters({ market: "us" })), true);
  assert.equal(catalogQuery(f), "?q=fr0000");
});

test("fraîcheur : bornes de dates", () => {
  const now = new Date("2026-12-17T10:00:00Z");
  assert.deepEqual(freshnessBounds("30d", now), { gte: "2026-11-17" });
  assert.deepEqual(freshnessBounds("90d", now), { gte: "2026-09-18" });
  assert.deepEqual(freshnessBounds("stale", now), { lt: "2026-08-19" });
  assert.deepEqual(freshnessBounds("pending", now), { isNull: true });
  assert.equal(freshnessBounds("all", now), null);
});

test("journal : filtres en liste fermée, paramètres SQL et pagination", () => {
  const f = parseJournalFilters({ wrapper: "cto", currency: "XOF", horizon: "jamais", status: "archived" });
  assert.deepEqual(f, { status: "archived", wrapper: "cto", horizon: "all", currency: "XOF" });
  assert.deepEqual(totalsParams(f), { p_wrapper: "cto", p_horizon: null, p_currency: "XOF" });
  assert.ok(hasLineFilters(f));
  assert.ok(!hasLineFilters(parseJournalFilters({ status: "active" })));
  assert.deepEqual(journalExtraParams(f), { status: "archived", wrapper: "cto", horizon: undefined, currency: "XOF" });
  assert.equal(parseJournalFilters({ currency: "GBP" }).currency, "all");
});
