import {test} from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { enabledBillingMode,validCheckoutPrice,checkoutReservationKey,blocksNewSubscription } from "../src/lib/billing/checkout-policy.ts";

test("GARBA : ouverture checkout explicite, mode de clé compatible, et prérequis live",()=>{
 assert.equal(enabledBillingMode({enabled:false,mode:"test",key:"sk_test_fixture",liveLegalReady:false}),null);
 assert.equal(enabledBillingMode({enabled:true,mode:"test",key:"sk_test_fixture",liveLegalReady:false}),"test");
 assert.equal(enabledBillingMode({enabled:true,mode:"test",key:"sk_live_fixture",liveLegalReady:true}),null);
 assert.equal(enabledBillingMode({enabled:true,mode:"live",key:"sk_live_fixture",liveLegalReady:false}),null);
 assert.equal(enabledBillingMode({enabled:true,mode:"live",key:"rk_live_fixture",liveLegalReady:true}),"live");
});
test("GARBA : prix exact, EUR, récurrence, active et mode test/live contrôlés",()=>{
 const p={active:true,livemode:true,currency:"eur",unit_amount:1299,recurring:{interval:"month",interval_count:1},tax_behavior:"inclusive"};
 assert.equal(validCheckoutPrice(p,"monthly","live"),true);
 for(const q of [{...p,unit_amount:1298},{...p,currency:"usd"},{...p,active:false},{...p,livemode:false},{...p,tax_behavior:"exclusive"},{...p,recurring:{interval:"year",interval_count:1}}])assert.equal(validCheckoutPrice(q,"monthly","live"),false);
 assert.equal(validCheckoutPrice({...p,livemode:false,unit_amount:14289,recurring:{interval:"year",interval_count:1}},"yearly","test"),true);
 assert.equal(validCheckoutPrice(p,"monthly","test"),false);
});
test("GARBA : clé stable indépendante de l'écran, de la fenêtre temporelle et du choix tarifaire",()=>{
 assert.equal(checkoutReservationKey("attempt-fixture"),"ah-checkout-v2-attempt-fixture");
 assert.notEqual(checkoutReservationKey("attempt-fixture"),checkoutReservationKey("other"));
 for(const status of ["active","trialing","past_due","incomplete","unpaid","paused","unrecognized"])assert.equal(blocksNewSubscription(status),true,status);
 for(const status of ["canceled","incomplete_expired"])assert.equal(blocksNewSubscription(status),false,status);
});
test("GARBA : checkout passe par réservation durable et n'ouvre pas un mode non autorisé",()=>{
 const action=readFileSync("src/app/(member)/account/actions.ts","utf8");
 assert.ok(action.indexOf("checkoutMode()")<action.indexOf("await ensureStripeCustomer(profile)"));
 assert.match(action,/terms: z.literal\(LEGAL_UPDATED_AT\)/);
 const flow=readFileSync("src/lib/billing/checkout.ts","utf8");
 assert.match(flow,/billing_reserve_checkout_v1/);const orchestrator=readFileSync("src/lib/billing/checkout-orchestrator.ts","utf8");assert.match(orchestrator,/checkoutReservationKey\(a.attempt_id\)/);
 assert.match(orchestrator,/existingSubscription\(a.customer_id\)/);
 assert.match(flow,/metadata\?\.ah_attempt_id/);
 assert.doesNotMatch(action,/checkoutIdempotencyKey/);
});
