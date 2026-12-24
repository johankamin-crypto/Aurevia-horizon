import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LOCALES } from "../src/lib/i18n/config.ts";
import { findPrescriptiveTerms } from "../src/lib/domain/compliance.ts";
import { cancellationInfo, formatPrice, isoDateIn, previousDay, renewalReminderDue, RENEWAL_REMINDER_WINDOW_DAYS } from "../src/lib/billing/rules.ts";
import { DISCLAIMERS, renderCancellationConfirmation, renderRenewalReminder } from "../src/lib/alerts/templates.ts";
import { alertGate } from "../src/lib/alerts/eligibility.ts";

const DAY = 86_400;
const NOW = Date.UTC(2027, 0, 15, 12);
const nowS = NOW / 1000;
const yearly = { status: "active", cancel_at_period_end: false, cancel_at: null, interval: "year" };

test("rappel L215-1 : fenêtre entre 1 et 3 mois avant l'échéance, annuel non résilié uniquement", () => {
  assert.ok(RENEWAL_REMINDER_WINDOW_DAYS.min > 30 && RENEWAL_REMINDER_WINDOW_DAYS.max < 90);
  assert.equal(renewalReminderDue({ ...yearly, periodEnd: nowS + 60 * DAY }, NOW), true);
  assert.equal(renewalReminderDue({ ...yearly, periodEnd: nowS + 31 * DAY }, NOW), false, "trop tard (moins d'un mois)");
  assert.equal(renewalReminderDue({ ...yearly, periodEnd: nowS + 89 * DAY }, NOW), false, "trop tôt (plus de 3 mois)");
  assert.equal(renewalReminderDue({ ...yearly, interval: "month", periodEnd: nowS + 60 * DAY }, NOW), false, "mensuel : pas de rappel");
  assert.equal(renewalReminderDue({ ...yearly, cancel_at_period_end: true, periodEnd: nowS + 60 * DAY }, NOW), false, "déjà résilié");
  assert.equal(renewalReminderDue({ ...yearly, status: "canceled", periodEnd: nowS + 60 * DAY }, NOW), false);
});

test("résiliation L215-1-1 : demande et date d'effet", () => {
  const base = { status: "active", cancel_at_period_end: false, cancel_at: null, canceled_at: null, ended_at: null, periodEnd: nowS + 20 * DAY };
  assert.equal(cancellationInfo(base), null, "abonnement actif");
  assert.deepEqual(cancellationInfo({ ...base, cancel_at_period_end: true, cancel_at: nowS + 20 * DAY, canceled_at: nowS }), { requestedAt: nowS, effectiveAt: nowS + 20 * DAY });
  assert.deepEqual(cancellationInfo({ ...base, cancel_at_period_end: true, canceled_at: nowS }), { requestedAt: nowS, effectiveAt: nowS + 20 * DAY });
  assert.deepEqual(cancellationInfo({ ...base, status: "canceled", canceled_at: nowS, ended_at: nowS + 5 }), { requestedAt: nowS, effectiveAt: nowS + 5 });
  assert.equal(cancellationInfo({ ...base, cancel_at_period_end: false, canceled_at: null }), null, "résiliation annulée par le membre");
});

test("dates et prix : fuseau du membre, format par langue", () => {
  assert.equal(isoDateIn(Date.UTC(2027, 2, 31, 23, 30) / 1000, "Europe/Paris"), "2027-04-01");
  assert.equal(isoDateIn(Date.UTC(2027, 2, 31, 23, 30) / 1000, "Pas/Un_Fuseau"), "2027-04-01");
  assert.match(formatPrice(14289, "eur", "fr"), /^142,89\s€$/);
  assert.match(formatPrice(14289, "eur", "en"), /€142\.89/);
});

test("gabarits : encadré de la date limite, article cité, pas de lien de désabonnement, aucun langage prescriptif (fr, en, es)", () => {
  for (const locale of LOCALES) {
    const ctx = { appUrl: "https://example.test", unsubscribeUrl: "https://example.test/unsub", locale };
    const r = renderRenewalReminder({ periodEnd: "2027-03-15", deadline: "2027-03-14", price: "142,89 €" }, ctx);
    assert.ok(r.subject.includes("15/03/2027"), `${locale} : date d'échéance dans l'objet`);
    assert.match(r.html, /border:2px solid[^>]*>[^<]*14\/03\/2027/, `${locale} : date limite (veille) dans un encadré apparent`);
    assert.doesNotMatch(r.html, /border:2px solid[^>]*>[^<]*15\/03\/2027/, `${locale} : l'encadré ne donne pas le jour même`);
    assert.ok(r.text.includes("L215-1") && r.text.includes("142,89 €"));
    const noPrice = renderRenewalReminder({ periodEnd: "2027-03-15", deadline: "2027-03-14", price: null }, ctx);
    assert.doesNotMatch(noPrice.text, /€|\{price\}/, `${locale} : sans montant fiable, aucun montant affiché`);
    const c = renderCancellationConfirmation({ requestedOn: "2027-01-15", effectiveOn: "2027-02-01" }, ctx);
    assert.ok(c.text.includes("15/01/2027") && c.text.includes("01/02/2027") && c.text.includes("L215-1-1"));
    for (const m of [r, c]) {
      assert.ok(!m.html.includes("example.test/unsub") && !m.text.includes("example.test/unsub"), `${locale} : e-mail contractuel non désabonnable`);
      const body = m.text.replace(DISCLAIMERS[locale], "");
      assert.deepEqual(findPrescriptiveTerms(body), [], `${locale} : ${m.subject}`);
    }
  }
});

test("envoi : e-mails contractuels envoyés même au plan gratuit ou désabonné des alertes, jamais à une adresse supprimée", () => {
  for (const event_type of ["renewal_reminder", "cancellation_confirmation"]) {
    assert.equal(alertGate({ email: "a@b.c", event_type, opted_out: true, suppressed: false, entitled: false }), null);
    assert.equal(alertGate({ email: "a@b.c", event_type, opted_out: false, suppressed: true, entitled: true })?.outcome, "suppressed");
  }
});

test("interrupteur : rien n'est mis en file ni envoyé tant que BILLING_NOTICES_ENABLED n'est pas « true »", () => {
  const notices = readFileSync("src/lib/billing/notices.ts", "utf8");
  assert.match(notices, /optionalServerEnv\("BILLING_NOTICES_ENABLED"\) === "true"/);
  assert.equal((notices.match(/if \(!billingNoticesEnabled\(\)\)/g) ?? []).length, 2, "les deux mises en file sont gardées");
  const dispatcher = readFileSync("src/lib/alerts/dispatcher.ts", "utf8");
  assert.match(dispatcher, /if \(!billingNoticesEnabled\(\)\) return \{ outcome: "cancelled", error: "billing_notices_disabled" \}/);
  const webhook = readFileSync("src/app/api/webhooks/stripe/route.ts", "utf8");
  assert.match(webhook, /queueCancellationConfirmation\(subscription\.id\)/);
  assert.match(readFileSync("src/app/api/cron/[job]/route.ts", "utf8"), /"billing-notices"\(\)/);
  assert.ok(!/"crons"/.test(readFileSync("vercel.json", "utf8")), "aucune planification active");
});

test("date limite = veille de l'échéance, y compris en début de mois et d'année", () => {
  assert.equal(previousDay("2027-03-15"), "2027-03-14");
  assert.equal(previousDay("2027-03-01"), "2027-02-28");
  assert.equal(previousDay("2028-03-01"), "2028-02-29");
  assert.equal(previousDay("2027-01-01"), "2026-12-31");
});

test("montant du rappel : aperçu de la prochaine facture Stripe, jamais le prix catalogue", () => {
  const notices = readFileSync("src/lib/billing/notices.ts", "utf8");
  assert.match(notices, /invoices\.createPreview\(\{ subscription: subscriptionId \}\)/);
  assert.doesNotMatch(notices, /unit_amount/);
  const dispatcher = readFileSync("src/lib/alerts/dispatcher.ts", "utf8");
  assert.match(dispatcher, /payload\.amount_source === "upcoming_invoice"/);
  assert.match(dispatcher, /deadline: previousDay\(periodEndDate\)/);
});
