/**
 * Résilience sous forte concurrence (pic de connexions simultanées) :
 * limitation de débit, anti-stampede, délais bornés, sections dégradées, idempotence du paiement,
 * et vérifications statiques des routes critiques.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createSingleFlight,
  FetchTimeoutError,
  fixedWindowRateLimit,
  isTransientAuthError,
  settle,
  windowKey,
  withTimeout,
  type CounterStore,
} from "../src/lib/connectors/resilience.ts";
import { checkoutIdempotencyKey, CHECKOUT_IDEMPOTENCY_WINDOW_SECONDS } from "../src/lib/billing/idempotency.ts";

/** Compteur partagé simulé : INCR atomique (comme Redis), avec une latence aléatoire pour mélanger les appels. */
function memoryCounter(): CounterStore & { calls: number } {
  const counts = new Map<string, number>();
  const store = {
    calls: 0,
    async incrWithExpiry(key: string) {
      store.calls += 1;
      await new Promise((r) => setTimeout(r, Math.random() * 5));
      const next = (counts.get(key) ?? 0) + 1;
      counts.set(key, next);
      return next;
    },
  };
  return store;
}

const NOW = Date.UTC(2026, 11, 24, 21, 0, 0);

// ------------------------------------------------------------------ limitation de débit
test("débit : 500 requêtes simultanées pour un même membre → exactement la limite acceptée", async () => {
  const store = memoryCounter();
  const cfg = { limit: 30, windowSeconds: 600 };
  const results = await Promise.all(Array.from({ length: 500 }, () => fixedWindowRateLimit(store, "loginIp", "203.0.113.7", cfg, NOW)));
  assert.equal(results.filter((r) => r.allowed).length, 30);
  assert.equal(results.filter((r) => !r.allowed).length, 470);
  assert.ok(results.every((r) => !r.degraded));
  assert.ok(results.every((r) => r.retryAfterSeconds > 0 && r.retryAfterSeconds <= 600));
});

test("débit : 10 000 membres différents en rafale → aucun ne bloque les autres", async () => {
  const store = memoryCounter();
  const cfg = { limit: 4, windowSeconds: 60 };
  const results = await Promise.all(
    Array.from({ length: 10_000 }, (_, i) => fixedWindowRateLimit(store, "agent", `user-${i}`, cfg, NOW)),
  );
  assert.equal(results.filter((r) => r.allowed).length, 10_000);
});

test("débit : nouvelle fenêtre → compteur remis à zéro ; clés séparées par nom de limite", async () => {
  const store = memoryCounter();
  const cfg = { limit: 2, windowSeconds: 60 };
  for (let i = 0; i < 3; i++) await fixedWindowRateLimit(store, "quiz", "u1", cfg, NOW);
  assert.equal((await fixedWindowRateLimit(store, "quiz", "u1", cfg, NOW)).allowed, false);
  assert.equal((await fixedWindowRateLimit(store, "quiz", "u1", cfg, NOW + 60_000)).allowed, true);
  assert.equal((await fixedWindowRateLimit(store, "search", "u1", cfg, NOW)).allowed, true);
  assert.notEqual(windowKey("quiz", "u1", 60, NOW).key, windowKey("quiz", "u1", 60, NOW + 60_000).key);
});

test("débit : stockage en panne → « fail-open » signalé, jamais d'exception (l'application ne plante pas)", async () => {
  const errors: unknown[] = [];
  const broken: CounterStore = { incrWithExpiry: async () => Promise.reject(new Error("Upstash HTTP 503")) };
  const results = await Promise.all(
    Array.from({ length: 200 }, () => fixedWindowRateLimit(broken, "login", "x", { limit: 5, windowSeconds: 600 }, NOW, (e) => errors.push(e))),
  );
  assert.ok(results.every((r) => r.allowed && r.degraded));
  assert.equal(errors.length, 200);
});

// ------------------------------------------------------------------ anti-stampede
test("anti-stampede : 1 000 lectures simultanées d'une même clé → un seul chargement en base", async () => {
  const singleFlight = createSingleFlight();
  let loads = 0;
  const loader = async () => {
    loads += 1;
    await new Promise((r) => setTimeout(r, 20));
    return { page: 1 };
  };
  const values = await Promise.all(Array.from({ length: 1000 }, () => singleFlight("catalog:p1", loader)));
  assert.equal(loads, 1);
  assert.ok(values.every((v) => v.page === 1));
  // Clé libérée après coup : un chargement ultérieur repart normalement
  await singleFlight("catalog:p1", loader);
  assert.equal(loads, 2);
});

test("anti-stampede : un échec est transmis à tous, puis la clé est libérée (pas de blocage)", async () => {
  const singleFlight = createSingleFlight();
  let calls = 0;
  const failing = async () => {
    calls += 1;
    await new Promise((r) => setTimeout(r, 5));
    throw new Error("db down");
  };
  const settled = await Promise.allSettled(Array.from({ length: 50 }, () => singleFlight("k", failing)));
  assert.equal(calls, 1);
  assert.ok(settled.every((s) => s.status === "rejected"));
  assert.equal(await singleFlight("k", async () => "ok"), "ok");
});

// ------------------------------------------------------------------ délais bornés
test("délai : un appel trop lent est interrompu proprement (FetchTimeoutError)", async () => {
  const slow = (_: RequestInfo | URL, init?: RequestInit) =>
    new Promise<Response>((resolve, reject) => {
      const t = setTimeout(() => resolve(new Response("late")), 1_000);
      init?.signal?.addEventListener("abort", () => {
        clearTimeout(t);
        reject(init.signal?.reason);
      });
    });
  const started = Date.now();
  await assert.rejects(withTimeout(50, slow)("https://example.test"), (e: unknown) => e instanceof FetchTimeoutError && e.ms === 50);
  assert.ok(Date.now() - started < 500, "échec rapide");
  assert.equal(isTransientAuthError(new FetchTimeoutError(50)), true);
});

test("délai : un appel rapide passe ; l'annulation de l'appelant reste la sienne", async () => {
  const fast = async () => new Response("ok");
  assert.equal(await (await withTimeout(1_000, fast)("https://example.test")).text(), "ok");
  const controller = new AbortController();
  const waiting = (_: RequestInfo | URL, init?: RequestInit) =>
    new Promise<Response>((_, reject) => init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError"))));
  const p = withTimeout(5_000, waiting)("https://example.test", { signal: controller.signal });
  controller.abort();
  await assert.rejects(p, (e: unknown) => (e as Error).name === "AbortError");
});

test("authentification : seule une panne passagère évite la déconnexion (pas une absence de session)", () => {
  assert.equal(isTransientAuthError({ name: "AuthRetryableFetchError", status: 0 }), true);
  assert.equal(isTransientAuthError({ name: "AuthApiError", status: 503 }), true);
  assert.equal(isTransientAuthError({ name: "AuthSessionMissingError", status: 400 }), false);
  assert.equal(isTransientAuthError({ name: "AuthInvalidJwtError", status: 401 }), false);
  assert.equal(isTransientAuthError(null), false);
});

// ------------------------------------------------------------------ sections dégradées
test("dégradé : une section en échec renvoie sa valeur de repli et est signalée", async () => {
  const reported: unknown[] = [];
  const ok = await settle(async () => [1, 2], [], (e) => reported.push(e));
  const ko = await settle(async () => Promise.reject(new Error("timeout")), [] as number[], (e) => reported.push(e));
  assert.deepEqual(ok, { value: [1, 2], failed: false });
  assert.deepEqual(ko, { value: [], failed: true });
  assert.equal(reported.length, 1);
});

// ------------------------------------------------------------------ idempotence du paiement
test("paiement : double-clic ou deux onglets → même clé ; autre formule ou fenêtre suivante → nouvelle clé", () => {
  const user = "a71de986-d1e1-47fc-bc0f-f49930e8abc1";
  const params = { customerId: "cus_123", tier: "investor", interval: "monthly", origin: "upgrade", next: "", locale: "fr" };
  const k1 = checkoutIdempotencyKey(user, params, NOW);
  assert.equal(checkoutIdempotencyKey(user, { ...params }, NOW + 1_000), k1);
  // ordre des clés sans effet
  assert.equal(checkoutIdempotencyKey(user, { locale: "fr", next: "", origin: "upgrade", interval: "monthly", tier: "investor", customerId: "cus_123" }, NOW), k1);
  assert.notEqual(checkoutIdempotencyKey(user, { ...params, interval: "yearly" }, NOW), k1);
  assert.notEqual(checkoutIdempotencyKey("00000000-0000-0000-0000-000000000000", params, NOW), k1);
  assert.notEqual(checkoutIdempotencyKey(user, params, NOW + CHECKOUT_IDEMPOTENCY_WINDOW_SECONDS * 1000), k1);
  assert.match(k1, /^ah-checkout-[0-9a-f]{40}$/);
  assert.doesNotMatch(k1, /cus_|a71de986/);
});

// ------------------------------------------------------------------ routes critiques (vérifications statiques)
const read = (p: string) => readFileSync(p, "utf8");

test("connexion : IP limitée largement (IP partagées des mobiles), e-mail strictement ; débit avant tout appel à l'authentification", () => {
  const rl = read("src/lib/connectors/rate-limit.ts");
  assert.match(rl, /login: \{ limit: 5, windowSeconds: 600 \}/);
  assert.match(rl, /loginIp: \{ limit: 30, windowSeconds: 600 \}/);
  assert.match(rl, /fixedWindowRateLimit\(redisCounter/);
  const login = read("src/app/login/actions.ts");
  assert.equal((login.match(/rateLimit\("loginIp", ip\)/g) ?? []).length, 3);
  assert.equal((login.match(/rateLimit\("login", `email:\$\{emailKey\}`\)/g) ?? []).length, 3);
  for (const fn of ["signInWithOtp", "resetPasswordForEmail", "signInWithPassword({"]) {
    const at = login.indexOf(`supabase.auth.${fn}`);
    if (at === -1) continue;
    assert.ok(login.lastIndexOf('rateLimit("loginIp"', at) !== -1, `${fn} : limite avant l'appel`);
  }
});

test("Supabase : chaque client borne ses appels dans le temps ; le proxy ne déconnecte pas sur panne passagère", () => {
  assert.match(read("src/lib/supabase/server.ts"), /global: \{ fetch: withTimeout\(SUPABASE_USER_TIMEOUT_MS\) \}/);
  assert.match(read("src/lib/supabase/admin.ts"), /global: \{ fetch: withTimeout\(SUPABASE_ADMIN_TIMEOUT_MS\) \}/);
  const proxy = read("src/proxy.ts");
  assert.match(proxy, /global: \{ fetch: withTimeout\(PROXY_AUTH_TIMEOUT_MS\) \}/);
  assert.match(proxy, /if \(error && isTransientAuthError\(error\)\) return response;/);
  assert.doesNotMatch(read("src/lib/connectors/resilience.ts"), /^import /m, "module utilisable par le proxy, sans dépendance Node");
});

test("cache partagé : anti-stampede commun ; référentiel servi depuis le cache, recherche limitée", () => {
  assert.match(read("src/lib/connectors/cache.ts"), /return singleFlight\(fullKey,/);
  const ref = read("src/lib/reference/queries.ts");
  assert.match(ref, /if \(f\.q\) return loadReferencePage\(f\);/);
  assert.match(ref, /cachedInNamespace\(CACHE_NAMESPACES\.catalog, key, 300/);
  assert.match(ref, /await Promise\.all\(\[/);
  assert.match(read("src/app/(member)/assets/etf/page.tsx"), /rateLimit\("search", profile\.id\)/);
  assert.match(read("src/app/(member)/assets/page.tsx"), /rateLimit\("search", userId\)/);
});

test("tableau de bord et guide : un seul aller-retour parallèle, sections facultatives dégradées proprement", () => {
  const dash = read("src/app/(member)/dashboard/page.tsx");
  assert.doesNotMatch(dash, /hasOwnJournalEntries/);
  assert.ok((dash.match(/settle\(\(\) =>/g) ?? []).length >= 6);
  assert.match(dash, /\{partial && \(/);
  const guide = read("src/app/(member)/guide/actions.ts");
  assert.doesNotMatch(guide, /hasOwnJournalEntries/);
  // Guide : quota réservé en base AVANT l'IA, délai borné, question rendue si l'IA échoue
  assert.ok(guide.indexOf('await reserveAgentQuestion(') > 0 && guide.indexOf('await reserveAgentQuestion(') < guide.indexOf('await generateText('));
  assert.match(guide, /abortSignal:\s*AbortSignal\.timeout\(Math\.min\(AGENT_TIMEOUT_MS,12000\)\)/);
  assert.match(guide, /releaseAgentQuestion\(userId,\s*questionId\)/);
});

test("paiement et webhook : anti-doublon côté Stripe et côté base", () => {
  const account = read("src/app/(member)/account/actions.ts");
  assert.match(account, /idempotencyKey: `ah-customer-\$\{profile\.id\}`/);
  const checkout=read("src/lib/billing/checkout.ts");
  assert.match(read("src/lib/billing/checkout-orchestrator.ts"),/checkoutReservationKey\(a.attempt_id\)/);
  assert.match(checkout,/\}, \{ idempotencyKey \}\)/);
  assert.match(account, /rateLimit\("billing", profile\.id\)/);
  assert.match(account, /effectiveTier\(profile\) !== "free" && profile\.stripe_subscription_id/);
  const webhook = read("src/app/api/webhooks/stripe/route.ts");
  assert.ok(webhook.indexOf("constructEvent(") < webhook.indexOf('rpc("claim_billing_event"'), "signature vérifiée avant tout");
  assert.match(webhook, /claim === "duplicate"/);
  assert.match(webhook, /claim === "in_progress"[\s\S]*status: 409/);
  const stripe = read("src/lib/stripe/server.ts");
  assert.match(stripe, /maxNetworkRetries: 2/);
  assert.match(stripe, /timeout: 15_000/);
});
