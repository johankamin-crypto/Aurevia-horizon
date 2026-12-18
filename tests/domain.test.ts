import { test } from "node:test";
import assert from "node:assert/strict";
import { totalsByCurrency } from "../src/lib/domain/totals.ts";
import { formatMoney, toFiniteNumber, indicativeXofFromEur, EMPTY_VALUE } from "../src/lib/domain/money.ts";
import { currentPeriodMonth, nextInvestmentDate, normalizePeriodMonth } from "../src/lib/domain/dates.ts";
import { journalEntrySchema, journalReviewSchema, anomalyReportSchema } from "../src/lib/domain/schemas.ts";

const ASSET = "00000000-0000-4000-8000-000000000001";

test("totaux : jamais d'addition entre devises, lignes inactives exclues", () => {
  const totals = totalsByCurrency([
    { monthly_amount: "150.10", monthly_currency: "EUR", is_active: true },
    { monthly_amount: 49.9, monthly_currency: "EUR", is_active: true },
    { monthly_amount: 100, monthly_currency: "USD", is_active: true },
    { monthly_amount: 50000, monthly_currency: "XOF", is_active: true },
    { monthly_amount: 999, monthly_currency: "EUR", is_active: false },
    { monthly_amount: "abc", monthly_currency: "USD", is_active: true },
  ]);
  assert.deepEqual(totals, [
    { currency: "EUR", monthly: 200, annual: 2400, lines: 2 },
    { currency: "USD", monthly: 100, annual: 1200, lines: 1 },
    { currency: "XOF", monthly: 50000, annual: 600000, lines: 1 },
  ]);
});

test("totaux : précision au centime (0,1 + 0,2)", () => {
  const [eur] = totalsByCurrency([
    { monthly_amount: 0.1, monthly_currency: "EUR", is_active: true },
    { monthly_amount: 0.2, monthly_currency: "EUR", is_active: true },
  ]);
  assert.equal(eur?.monthly, 0.3);
});

test("affichage : jamais NaN ni null", () => {
  assert.equal(formatMoney(null, "EUR"), EMPTY_VALUE);
  assert.equal(formatMoney("NaN", "EUR"), EMPTY_VALUE);
  assert.equal(formatMoney(undefined, "USD"), EMPTY_VALUE);
  assert.equal(formatMoney(10, null), EMPTY_VALUE);
  assert.equal(toFiniteNumber(Infinity), null);
  assert.equal(indicativeXofFromEur(null), EMPTY_VALUE);
  assert.match(formatMoney(50000, "XOF"), /50\s?000/);
  assert.doesNotMatch(formatMoney(50000, "XOF"), /,00/); // pas de centimes en XOF
});

test("repère XOF indicatif : 1 EUR = 655,957 XOF (arrondi)", () => {
  assert.match(indicativeXofFromEur(100), /65\s?596/);
});

test("dates : fuseau du profil et jours 1–28", () => {
  // 31 décembre 23h30 UTC = 1er janvier à Paris
  const now = new Date("2026-12-31T23:30:00Z");
  assert.equal(currentPeriodMonth("Europe/Paris", now), "2027-01-01");
  assert.equal(currentPeriodMonth("Africa/Abidjan", now), "2026-12-01");
  assert.equal(currentPeriodMonth("Fuseau/Invalide", now), "2026-12-01");
  assert.equal(nextInvestmentDate(28, "UTC", new Date("2027-02-10T12:00:00Z")), "2027-02-28");
  assert.equal(nextInvestmentDate(5, "UTC", new Date("2026-12-20T12:00:00Z")), "2027-01-05");
  assert.equal(nextInvestmentDate(99, "UTC", new Date("2026-03-01T12:00:00Z")), "2026-03-28");
  assert.equal(normalizePeriodMonth("2026-13"), null);
  assert.equal(normalizePeriodMonth("2026-02"), "2026-02-01");
});

test("schéma journal : liste blanche et bornes", () => {
  const ok = journalEntrySchema.safeParse({
    asset_id: ASSET,
    account_wrapper: "pea",
    horizon: "long",
    monthly_amount: "1 250,50",
    monthly_currency: "EUR",
    investment_day_of_month: "28",
    personal_thesis: "  ",
    alert_mode: "monthly_digest",
    is_active: "on",
    user_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", // champ interdit : ignoré
    role: "admin",
  });
  assert.ok(ok.success);
  assert.equal(ok.data.monthly_amount, 1250.5);
  assert.equal(ok.data.personal_thesis, null);
  assert.ok(!("user_id" in ok.data) && !("role" in ok.data));

  const base = { asset_id: ASSET, account_wrapper: "cto", horizon: "long", monthly_amount: "10", monthly_currency: "EUR" };
  assert.ok(!journalEntrySchema.safeParse({ ...base, investment_day_of_month: "29" }).success);
  assert.ok(!journalEntrySchema.safeParse({ ...base, investment_day_of_month: "0" }).success);
  assert.ok(!journalEntrySchema.safeParse({ ...base, investment_day_of_month: "2.5" }).success);
  assert.ok(!journalEntrySchema.safeParse({ ...base, investment_day_of_month: "5", monthly_amount: "-3" }).success);
  assert.ok(!journalEntrySchema.safeParse({ ...base, investment_day_of_month: "5", monthly_amount: "1e5" }).success);
  assert.ok(!journalEntrySchema.safeParse({ ...base, account_wrapper: "pea", monthly_currency: "USD", investment_day_of_month: "5" }).success);
});

test("schéma révision : montant et devise vont ensemble", () => {
  const base = { journal_entry_id: ASSET, period_month: "2026-12", note: "ok" };
  assert.ok(journalReviewSchema.safeParse(base).success);
  assert.ok(!journalReviewSchema.safeParse({ ...base, allocated_amount_note: "10" }).success);
  const r = journalReviewSchema.safeParse({ ...base, allocated_amount_note: "10,5", allocated_currency: "XOF" });
  assert.ok(r.success && r.data.period_month === "2026-12-01" && r.data.allocated_amount_note === 10.5);
});

test("schéma signalement : cible et motif « autre »", () => {
  assert.ok(anomalyReportSchema.safeParse({ target_type: "course", target_id: "B2", reason: "display_issue" }).success);
  assert.ok(!anomalyReportSchema.safeParse({ target_type: "course", target_id: "Z9", reason: "data_error" }).success);
  assert.ok(!anomalyReportSchema.safeParse({ target_type: "asset", target_id: "pas-un-uuid", reason: "data_error" }).success);
  assert.ok(!anomalyReportSchema.safeParse({ target_type: "asset", target_id: ASSET, reason: "other", description: "court" }).success);
});
