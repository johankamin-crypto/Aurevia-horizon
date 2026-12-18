import { test } from "node:test";
import assert from "node:assert/strict";
import {
  nextDateForDay,
  renderAssetEvent,
  renderDailyBrief,
  renderMonthlyDigest,
  renderWelcome,
  DISCLAIMER,
  type DigestLine,
} from "../src/lib/alerts/templates.ts";
import { unsubscribeToken, unsubscribeUrls, verifyUnsubscribeToken } from "../src/lib/alerts/unsubscribe.ts";
import { findPrescriptiveTerms } from "../src/lib/domain/compliance.ts";

const ctx = { appUrl: "https://app.example.com", unsubscribeUrl: "https://app.example.com/desabonnement?u=x&t=y" };
const line = (over: Partial<DigestLine>): DigestLine => ({
  entryId: "e1",
  assetName: "Fonds A",
  isDemo: false,
  wrapper: "pea",
  horizon: "long",
  amount: 100,
  currency: "EUR",
  investmentDate: "2027-01-05",
  ...over,
});

const lines = [
  line({ entryId: "e1", amount: 100, currency: "EUR", investmentDate: "2027-01-05" }),
  line({ entryId: "e2", amount: "50.5", currency: "EUR", investmentDate: "2027-01-06" }),
  line({ entryId: "e3", assetName: "Valeur BRVM", wrapper: "brvm_sgi", amount: 50000, currency: "XOF", investmentDate: "2027-01-06" }),
  line({ entryId: "e4", assetName: "Action US", wrapper: "cto", amount: 100, currency: "USD", investmentDate: "2027-01-08" }),
];

test("récapitulatif mensuel : totaux par devise, jamais additionnés", () => {
  const r = renderMonthlyDigest({ anchorDate: "2027-01-05", timezone: "Europe/Paris", lines, events: [] }, ctx);
  assert.match(r.subject, /du 05\/01\/2027 au 08\/01\/2027/);
  assert.match(r.text, /150,50\s?€ \(2 lignes\)/);
  assert.match(r.text, /50\s?000\s?F\s?CFA \(1 ligne\)/);
  assert.match(r.text, /100,00\s?\$US \(1 ligne\)/);
  assert.match(r.text, /jamais additionnées/);
  assert.doesNotMatch(r.text, /50\s?250|50\s?350/); // aucune somme inter-devises
  assert.match(r.text, /fuseau Europe\/Paris/);
  assert.match(r.text, /Ne plus recevoir ces e-mails/);
  assert.match(r.html, /https:\/\/app\.example\.com\/journal/);
});

test("récapitulatif d'une seule devise : pas de mention inter-devises", () => {
  const r = renderMonthlyDigest({ anchorDate: "2027-01-05", timezone: "UTC", lines: [lines[0]!], events: [] }, ctx);
  assert.match(r.subject, /le 05\/01\/2027/);
  assert.doesNotMatch(r.text, /jamais additionnées/);
});

test("échappement HTML des noms (aucune injection)", () => {
  const r = renderMonthlyDigest(
    { anchorDate: "2027-01-05", timezone: "UTC", lines: [line({ assetName: '<script>alert("x")</script>' })], events: [] },
    ctx,
  );
  assert.doesNotMatch(r.html, /<script>/);
  assert.match(r.html, /&lt;script&gt;/);
});

test("conformité : aucun langage prescriptif dans tous les gabarits", () => {
  const events = [
    { assetName: "Fonds A", event: "lifecycle_change", from: "active", to: "suspended", at: "2027-01-04T10:00:00Z" },
    { assetName: "Fonds B", event: "asset_archived", from: "published", to: "archived", at: "2027-01-04T10:00:00Z" },
    { assetName: "Fonds C", event: "asset_updated", from: null, to: null, at: "2027-01-04T10:00:00Z" },
  ];
  const outputs = [
    renderWelcome("full", ctx),
    renderWelcome("express", ctx),
    renderWelcome("direct", ctx),
    renderMonthlyDigest({ anchorDate: "2027-01-05", timezone: "Europe/Paris", lines, events }, ctx),
    renderDailyBrief({ localDate: "2027-01-10", timezone: "Africa/Abidjan", lines, events }, ctx),
    renderDailyBrief({ localDate: "2027-01-10", timezone: "Africa/Abidjan", lines, events: [] }, ctx),
    ...events.map((e) => renderAssetEvent({ ...e, assetId: "a1" }, ctx)),
  ];
  for (const o of outputs) {
    // Le contenu (hors mention légale fixe, qui cite les termes pour les nier) ne doit rien prescrire
    assert.ok(o.text.includes(DISCLAIMER), "mention légale présente");
    assert.deepEqual(findPrescriptiveTerms(`${o.subject}\n${o.text.replace(DISCLAIMER, "")}`), [], o.subject);
  }
  assert.match(renderAssetEvent({ ...events[0]!, assetId: "a1" }, ctx).text, /Actif → Suspendu/);
  // La bienvenue est transactionnelle : pas de lien de désabonnement des alertes
  assert.doesNotMatch(renderWelcome("full", ctx).text, /Ne plus recevoir/);
});

test("prochaine date d'un jour 1–28 (passage de mois et d'année)", () => {
  assert.equal(nextDateForDay("2027-01-05", 5), "2027-01-05");
  assert.equal(nextDateForDay("2027-01-30", 1), "2027-02-01");
  assert.equal(nextDateForDay("2027-12-20", 5), "2028-01-05");
  assert.equal(nextDateForDay("2027-02-01", 28), "2027-02-28");
});

test("lien de désabonnement : signé, propre au membre, infalsifiable", () => {
  const secret = "s".repeat(40);
  const user = "ffffffff-ffff-4fff-8fff-ffffffffffff";
  const t = unsubscribeToken(user, secret);
  assert.equal(t.length, 32);
  assert.ok(verifyUnsubscribeToken(user, t, secret));
  assert.ok(!verifyUnsubscribeToken("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", t, secret), "autre membre");
  assert.ok(!verifyUnsubscribeToken(user, t, "autre-secret".repeat(4)), "autre secret");
  assert.ok(!verifyUnsubscribeToken(user, `${t.slice(0, 31)}x`, secret), "jeton modifié");
  assert.ok(!verifyUnsubscribeToken("pas-un-uuid", t, secret));
  assert.ok(!verifyUnsubscribeToken(user, null, secret));
  assert.deepEqual(unsubscribeUrls("https://a.b", user, undefined), { page: "https://a.b/account", oneClick: null });
  assert.match(unsubscribeUrls("https://a.b", user, secret).oneClick ?? "", /^https:\/\/a\.b\/api\/email\/unsubscribe\?u=/);
});
