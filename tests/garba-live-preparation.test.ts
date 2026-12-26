import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { selectedStripeMode, stripeNames, keyMatchesMode, eventMatchesMode, completedSubscriptionIsPaid } from "../src/lib/stripe/mode-policy.ts";

test("Le live ne peut être choisi que sur une production explicitement autorisée", () => {
  for (const deployment of [undefined, "development", "preview", "production"]) {
    assert.equal(selectedStripeMode("live", deployment, false), null);
    if (deployment !== "production") assert.equal(selectedStripeMode("live", deployment, true), null);
    assert.equal(selectedStripeMode("test", deployment, true), "test");
  }
  assert.equal(selectedStripeMode(undefined, "production", true), null);
  assert.equal(selectedStripeMode("live", "production", true), "live");
});
test("Secrets, prix et événements Stripe ne sont jamais interchangeables", () => {
  assert.notEqual(stripeNames.test.key, stripeNames.live.key);
  assert.notEqual(stripeNames.test.webhook, stripeNames.live.webhook);
  assert.notEqual(stripeNames.test.monthly, stripeNames.live.monthly);
  assert.notEqual(stripeNames.test.yearly, stripeNames.live.yearly);
  for (const mode of ["test", "live"] as const) {
    assert.equal(keyMatchesMode(`rk_${mode}_fixture`, mode),true);
    assert.equal(keyMatchesMode(`sk_${mode === "test" ? "live" : "test"}_fixture`, mode),false);
    assert.equal(keyMatchesMode(undefined,mode),false);
  }
  assert.equal(eventMatchesMode(false,"test"),true);
  assert.equal(eventMatchesMode(true,"test"),false);
  assert.equal(eventMatchesMode(false,"live"),false);
  assert.equal(eventMatchesMode(true,"live"),true);
  assert.equal(eventMatchesMode(true,null),false);
  assert.equal(eventMatchesMode(false,null),false);
  const webhook=readFileSync("src/app/api/webhooks/stripe/route.ts","utf8");
  assert.ok(webhook.indexOf("if (!eventMatchesMode")<webhook.indexOf('rpc("claim_billing_event"'));
  assert.match(webhook,/checkout\.session\.async_payment_succeeded/);
});
test("Checkout asynchrone impayé n'active pas de droits", () => {
  for(const status of ["unpaid", null, undefined]) assert.equal(completedSubscriptionIsPaid({mode:"subscription",subscription:"fixture",payment_status:status}),false);
  assert.equal(completedSubscriptionIsPaid({mode:"subscription",subscription:"fixture",payment_status:"paid"}),true);
  assert.equal(completedSubscriptionIsPaid({mode:"subscription",subscription:"fixture",payment_status:"no_payment_required"}),true);
  assert.equal(completedSubscriptionIsPaid({mode:"payment",subscription:"fixture",payment_status:"paid"}),false);
  assert.equal(completedSubscriptionIsPaid({mode:"subscription",subscription:null,payment_status:"paid"}),false);
});
test("Planificateur reste inactif par défaut et ne touche ni Redis ni aux données avant autorisation", () => {
  const cron = readFileSync("src/app/api/cron/[job]/route.ts","utf8");
  assert.ok(cron.indexOf('if (optionalServerEnv("CRON_JOBS_ENABLED")')<cron.indexOf('const result = await run()'));
  const env = readFileSync(".env.example","utf8");
  assert.match(env,/^CRON_JOBS_ENABLED=false$/m);
  assert.match(env,/^BILLING_LIVE_ACTIVATED=false$/m);
  assert.match(env,/^STRIPE_LIVE_SECRET_KEY=$/m);
  assert.ok(!JSON.parse(readFileSync("vercel.json","utf8")).crons);
});

test("Le gabarit futur couvre les tâches nécessaires sans les activer ni lancer le robot", () => {
  const active = JSON.parse(readFileSync("vercel.json", "utf8"));
  const launch = JSON.parse(readFileSync("docs/vercel-crons.launch.json", "utf8"));
  assert.equal(active.crons, undefined);
  assert.deepEqual(launch.crons.map((c:{path:string}) => c.path).sort(), ["/api/cron-withdrawal","/api/cron/alerts-dispatch","/api/cron/alerts-plan","/api/cron/billing-notices","/api/cron/cleanup","/api/cron/market-sync","/api/cron/stripe-reconcile"]);
  const checkout = readFileSync("src/lib/billing/checkout.ts", "utf8");
  assert.match(checkout,/WITHDRAWAL_REQUESTS_ENABLED/);
  assert.match(checkout,/CRON_JOBS_ENABLED/);
});
