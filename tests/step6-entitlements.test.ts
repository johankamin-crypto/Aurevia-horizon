import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  accessSituation,
  canUseFeature,
  hasPaidAccess,
  isPaidFeature,
  meetsTier,
  PAID_FEATURES,
  subscriptionTierInEffect,
  upgradePath,
  type EntitlementProfile,
  type PaidFeature,
} from "../src/lib/auth/entitlements.ts";
import { alertGate } from "../src/lib/alerts/eligibility.ts";
import { hasAdvancedFilters, parseCatalogFilters, stripAdvancedFilters } from "../src/lib/assets/catalog-filters.ts";
import { SUBSCRIPTION_STATUSES, SUBSCRIPTION_TIERS } from "../src/lib/domain/enums.ts";

const FEATURES = Object.keys(PAID_FEATURES) as PaidFeature[];
const member = (tier: EntitlementProfile["subscription_tier"], status: EntitlementProfile["subscription_status"]): EntitlementProfile => ({
  role: "member",
  subscription_tier: tier,
  subscription_status: status,
});

// ------------------------------------------------------------------ matrice des droits

test("matrice complète : accès payant ⇔ investor/pro ET active/trialing/past_due (miroir de la règle SQL)", () => {
  for (const tier of SUBSCRIPTION_TIERS) {
    for (const status of SUBSCRIPTION_STATUSES) {
      const expected = tier !== "free" && ["active", "trialing", "past_due"].includes(status);
      const p = member(tier, status);
      assert.equal(hasPaidAccess(p), expected, `${tier}/${status}`);
      for (const f of FEATURES) assert.equal(canUseFeature(p, f), expected, `${f} ${tier}/${status}`);
    }
  }
});

test("past_due conserve l'accès pendant les relances", () => {
  const p = member("investor", "past_due");
  assert.equal(subscriptionTierInEffect(p), "investor");
  assert.equal(accessSituation(p), "paid_past_due");
  for (const f of FEATURES) assert.ok(canUseFeature(p, f));
});

test("repassage en free : canceled, unpaid, paused, incomplete_expired => plus aucune fonction payante", () => {
  for (const status of ["canceled", "unpaid", "paused", "incomplete_expired"] as const) {
    const p = member("pro", status);
    assert.equal(subscriptionTierInEffect(p), "free", status);
    for (const f of FEATURES) assert.equal(canUseFeature(p, f), false, `${f} ${status}`);
    assert.equal(accessSituation(p), "free_subscription_ended", status);
  }
});

test("compte jamais abonné : situation distincte d'un ancien abonné", () => {
  assert.equal(accessSituation(member("free", "none")), "free_never_subscribed");
  assert.equal(accessSituation({ ...member("free", "none"), stripe_subscription_id: "sub_x" }), "free_subscription_ended");
});

test("admin jamais bloqué, même sans abonnement Stripe", () => {
  for (const status of SUBSCRIPTION_STATUSES) {
    const admin: EntitlementProfile = { role: "admin", subscription_tier: "free", subscription_status: status };
    assert.ok(hasPaidAccess(admin));
    assert.ok(meetsTier(admin, "pro"));
    for (const f of FEATURES) assert.ok(canUseFeature(admin, f));
    assert.equal(accessSituation(admin), "admin");
  }
});

test("rôle subscriber sans statut valide n'ouvre rien (seul le statut Stripe compte)", () => {
  assert.equal(hasPaidAccess({ role: "subscriber", subscription_tier: "investor", subscription_status: "canceled" }), false);
});

test("Pro inclut Investor ; Investor n'atteint pas Pro", () => {
  assert.ok(meetsTier(member("pro", "active"), "investor"));
  assert.equal(meetsTier(member("investor", "active"), "pro"), false);
  assert.ok(meetsTier(member("investor", "trialing"), "investor"));
});

test("la formation n'est soumise à aucun plan : aucune fonction de formation dans PAID_FEATURES", () => {
  const keys = FEATURES.join(" ");
  for (const word of ["learn", "course", "quiz", "glossary", "glossaire", "onboarding", "progress"]) {
    assert.ok(!keys.includes(word), word);
  }
  assert.equal(isPaidFeature("learn"), false);
  assert.equal(isPaidFeature("__proto__"), false);
  assert.equal(isPaidFeature("journal"), true);
});

// ------------------------------------------------------------------ redirections

test("upgradePath : écran d'offre, next interne uniquement, jamais vers /upgrade (pas de boucle)", () => {
  assert.equal(upgradePath(), "/upgrade");
  assert.equal(upgradePath("journal", "/journal"), "/upgrade?feature=journal&next=%2Fjournal");
  assert.equal(upgradePath("overlap", "/overlap?ids=a&ids=b"), "/upgrade?feature=overlap&next=%2Foverlap%3Fids%3Da%26ids%3Db");
  assert.equal(upgradePath("journal", "//evil.example"), "/upgrade?feature=journal");
  assert.equal(upgradePath("journal", "https://evil.example"), "/upgrade?feature=journal");
  assert.equal(upgradePath("journal", "/upgrade?feature=journal"), "/upgrade?feature=journal");
  assert.ok(upgradePath("asset_dossier", "/assets/x").startsWith("/upgrade"));
});

/** Collecte récursive des fichiers d'une arborescence. */
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

test("routes payantes protégées côté serveur par requireFeature ; formation et /upgrade jamais", () => {
  const app = "src/app";
  const read = (p: string) => readFileSync(join(app, p), "utf8");
  for (const p of ["(member)/journal/new/page.tsx", "(member)/overlap/page.tsx"]) {
    assert.match(read(p), /requireFeature\("(journal|overlap)"/, p);
  }
  // Journal (liste et ligne) : abonné = complet ; ancien abonné avec des lignes = lecture seule ; sinon offre (v2)
  for (const p of ["(member)/journal/page.tsx", "(member)/journal/[id]/page.tsx"]) {
    assert.match(read(p), /requireJournalRead\(/, p);
  }
  const session = readFileSync("src/lib/auth/session.ts", "utf8");
  assert.match(session, /if \(canUseFeature\(ctx\.profile, "journal"\)\) return \{ \.\.\.ctx, readOnly: false \}/);
  assert.match(session, /redirect\(upgradePath\("journal", nextPath\)\)/);
  // Fiche : dossier complet conditionné côté serveur
  assert.match(read("(member)/assets/[id]/page.tsx"), /canUseFeature\(profile, "asset_dossier"\)/);
  assert.match(read("(member)/assets/page.tsx"), /stripAdvancedFilters/);
  // Actions d'écriture du journal : contrôle du plan
  assert.match(read("(member)/journal/actions.ts"), /checkFeature\("journal"\)/);

  const learning = walk(join(app, "(member)/learn")).concat(walk(join(app, "onboarding")), walk(join(app, "glossaire")), walk(join(app, "(member)/upgrade")));
  for (const f of learning) {
    const src = readFileSync(f, "utf8");
    assert.doesNotMatch(src, /\b(requireFeature|requireTier|checkFeature)\(/, `${f} ne doit dépendre d'aucun plan`);
  }
});

test("proxy : /upgrade exige une session (cible des redirections de plan)", () => {
  assert.match(readFileSync("src/proxy.ts", "utf8"), /"\/upgrade"/);
});

// ------------------------------------------------------------------ catalogue

test("filtres avancés retirés pour le plan gratuit, filtres de base conservés", () => {
  const f = parseCatalogFilters({ market: "euronext", pea: "yes", q: "monde", replication: "physical", distribution: "accumulating", freshness: "stale" });
  assert.ok(hasAdvancedFilters(f));
  const { filters, stripped } = stripAdvancedFilters(f);
  assert.ok(stripped);
  assert.equal(filters.q, null);
  assert.equal(filters.replication, "all");
  assert.equal(filters.distribution, "all");
  assert.equal(filters.freshness, "all");
  assert.equal(filters.market, "euronext");
  assert.equal(filters.pea, "yes");
  const basic = parseCatalogFilters({ market: "brvm" });
  assert.deepEqual(stripAdvancedFilters(basic), { filters: basic, stripped: false });
});

// ------------------------------------------------------------------ alertes

test("alertes : compte repassé en free => alerte en file annulée (plan_free) ; bienvenue toujours envoyée", () => {
  const base = { email: "a@example.test", opted_out: false, suppressed: false };
  assert.deepEqual(alertGate({ ...base, event_type: "monthly_digest", entitled: false }), { outcome: "cancelled", error: "plan_free" });
  assert.deepEqual(alertGate({ ...base, event_type: "asset_event", entitled: undefined }), { outcome: "cancelled", error: "plan_free" });
  assert.equal(alertGate({ ...base, event_type: "monthly_digest", entitled: true }), null);
  assert.equal(alertGate({ ...base, event_type: "onboarding_welcome", entitled: false }), null);
  // Ordre : adresse supprimée avant le plan, désabonnement après
  assert.deepEqual(alertGate({ ...base, suppressed: true, event_type: "daily_brief", entitled: false }), { outcome: "suppressed" });
  assert.deepEqual(alertGate({ ...base, opted_out: true, event_type: "daily_brief", entitled: true }), { outcome: "suppressed" });
  assert.deepEqual(alertGate({ ...base, email: null, event_type: "daily_brief", entitled: true }), { outcome: "suppressed", error: "no_email" });
});

// ------------------------------------------------------------------ cohérence SQL / TS

test("migration 006 : même règle de droit qu'en TypeScript et politiques restrictives présentes", () => {
  const sql = readFileSync("supabase/migrations/20261222014814_step6_paid_access.sql", "utf8");
  assert.match(sql, /p\.role = 'admin'/);
  assert.match(sql, /subscription_status in \('active', 'trialing', 'past_due'\)/);
  assert.match(sql, /subscription_tier in \('investor', 'pro'\)/);
  for (const policy of ["journal_paid_insert", "journal_paid_update", "reviews_paid_insert", "reviews_paid_update", "asset_details_paid_read"]) {
    assert.match(sql, new RegExp(`create policy ${policy} [\\s\\S]*?as restrictive`), policy);
  }
  // Aucune politique sur la formation ni de suppression bloquée
  assert.doesNotMatch(sql, /on public\.learning_progress/);
  assert.doesNotMatch(sql, /for delete/);
});
