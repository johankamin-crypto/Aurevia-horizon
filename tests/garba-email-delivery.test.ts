import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { classifyResendResponse } from "../src/lib/connectors/email-delivery-policy.ts";

test("Resend: succès établi uniquement par un identifiant fournisseur, y compris le replay", () => {
 assert.deepEqual(classifyResendResponse(200,{id:"fixture-message"},null),{status:"sent",providerMessageId:"fixture-message",replayed:false});
 assert.deepEqual(classifyResendResponse(200,{id:"fixture-message"},"true"),{status:"sent",providerMessageId:"fixture-message",replayed:true});
 for (const body of [null,{}, {id:""}, {id:123}]) assert.equal(classifyResendResponse(200,body,"true").status,"failed");
});
test("Resend: un conflit 409 n'est pas une preuve d'envoi", () => {
 assert.equal(classifyResendResponse(409,{name:"invalid_idempotent_request"},null).status,"failed");
 assert.equal(classifyResendResponse(409,null,null).status,"failed");
 assert.equal(classifyResendResponse(409,{name:"concurrent_idempotent_requests"},null).status,"rate_limited");
 assert.equal(classifyResendResponse(429,null,null).status,"rate_limited");
 for (const status of [400,401,403,503]) assert.equal(classifyResendResponse(status,null,null).status,"failed");
});
test("Aucun e-mail fantôme : double verrou, aucun envoi console déclaré envoyé, suppression en échec ferme", () => {
 const transport=readFileSync("src/lib/connectors/email.ts","utf8");
 assert.match(transport,/OUTBOUND_EMAIL_ENABLED/);
 assert.match(transport,/simulation_only_no_email_sent/);
 assert.match(transport,/resend_missing_key/);
 assert.match(transport,/throw new Error\("email_suppression_unavailable"\)/);
 const dispatch=readFileSync("src/lib/alerts/dispatcher.ts","utf8");
 assert.ok(dispatch.indexOf('throw new Error("outbound_email_disabled")')<dispatch.indexOf('rpc("claim_alert_batch"'));
});
