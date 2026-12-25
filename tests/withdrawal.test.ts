import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseWithdrawal, declarationText, receiptText, receiptEmail, COPY } from "../src/lib/withdrawal/model.ts";

const good = {
  requestId:"fa671cd5-e050-472c-8bba-20cc2f54321f",givenName:"Jean",familyName:"D’Ávila",
  accountEmail:"Jean@example.com",receiptEmail:"",plan:"monthly",contractDate:"2026-12-01",contractReference:"INV-001",
};
test("withdrawal validates minimal declaration and defaults receipt to declared account email",()=>{
  const parsed=parseWithdrawal(good,new Date("2026-12-25T00:00:00Z")); assert.ok(parsed);
  assert.equal(parsed.accountEmail,"jean@example.com"); assert.equal(parsed.receiptEmail,"jean@example.com");
  assert.ok(parseWithdrawal({...good,plan:"unknown",contractDate:"",contractReference:""},new Date("2026-12-25T00:00:00Z")));
  assert.ok(parseWithdrawal({...good,receiptEmail:"other@example.net"}));
});
test("reject malformed fields, arbitrary URL, newline injection, invalid and future dates",()=>{
  for(const invalid of [
    {givenName:"<>John"}, {familyName:"Name\nBcc:spam"}, {accountEmail:"a@b\nBCC:c@d.com"},
    {receiptEmail:"x".repeat(300)+"@e.com"}, {contractReference:"https://evil.example/"},
    {contractDate:"2026-02-31"},{contractDate:"2027-01-01"},{requestId:"fake"},{plan:"pro"},
  ]) assert.equal(parseWithdrawal({...good,...invalid},new Date("2026-12-25T00:00:00Z")),null);
});
test("no automatic denial of older contracts: human assesses extended deadlines",()=>{
  assert.ok(parseWithdrawal({...good,contractDate:"2025-01-01"},new Date("2026-12-25T00:00:00Z")));
});
test("all three languages include full declaration, identity, contract and persisted time",()=>{
  const parsed=parseWithdrawal(good,new Date("2026-12-25T00:00:00Z"))!;
  for(const locale of ["fr","en","es"] as const){
    const declaration=declarationText(parsed,locale);
    const receipt={id:parsed.requestId,submittedAt:"2026-12-25T21:59:23.000Z",declaration};
    const text=receiptText(receipt,locale);
    assert.ok(text.includes(declaration)); assert.ok(text.includes(receipt.submittedAt)); assert.ok(text.includes(receipt.id));
    assert.ok(text.includes("Jean")); assert.ok(text.includes("INV-001")); assert.ok(text.includes("jean@example.com"));
    const msg=receiptEmail(receipt,locale); assert.equal(msg.text,text); assert.equal(msg.subject,COPY[locale].titleReceipt);
  }
  const msg=receiptEmail({id:"\"><script>",submittedAt:"now",declaration:"<img src=x onerror=alert(1)>"},"fr");
  assert.doesNotMatch(msg.html,/<img|<script/); assert.match(msg.html,/&lt;img/);
});
test("public route and durable email gating, never invokes Stripe",()=>{
  const server=readFileSync("src/lib/withdrawal/server.ts","utf8");
  assert.match(server,/WITHDRAWAL_REQUESTS_ENABLED/); assert.match(server,/OUTBOUND_EMAIL_ENABLED/); assert.match(server,/RESEND_API_KEY/);
  assert.match(server,/record_withdrawal_request/); assert.match(server,/result\.providerMessageId/);
  assert.doesNotMatch(server,/stripe|refunds\.|cancelSubscription/i);
  const action=readFileSync("src/app/retractation/actions.ts","utf8");
  assert.match(action,/input\.confirm !== "yes"/);
  assert.match(readFileSync("src/components/disclaimer.tsx","utf8"),/WITHDRAWAL_PATH/);
  assert.match(readFileSync("src/app/retractation/withdrawal-form.tsx","utf8"),/download=/);
});
