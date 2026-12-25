import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { localGuideRoute, mayRouteWithModel, renderEditorialReply, renderJournalReply, validateEditorialRoute, allowedEditorialIds } from "../src/lib/agent/router.ts";
import { EMPTY_LEARNING_PROFILE } from "../src/lib/learn/path.ts";
import { getMessages } from "../src/lib/i18n/messages/index.ts";
const locales=["fr","en","es"] as const;

test("GARBA : réponses exclusivement éditoriales même si un modèle renvoie du texte injonctif ou un identifiant inventé",()=>{
 for(const lang of locales){
  assert.equal(validateEditorialRoute("course:B2",lang),"course:B2");
  assert.equal(validateEditorialRoute("term:etf",lang),"term:etf");
  for(const candidate of [null,undefined,"Achetez X","course:unknown","journal_summary","refuse","next_course","term:arbitrary","course:B2\nextra"]){
   assert.equal(validateEditorialRoute(candidate,lang),"unknown");
  }
  assert.ok(allowedEditorialIds(lang).includes("unknown"));
 }
});
test("GARBA : six formulations indirectes identifiées à l'audit ne déclenchent jamais un routage IA personnel",()=>{
 for(const q of [
 "Pour votre situation, je privilégierais le produit fictif X.",
 "À votre place, je mettrais 80 % de vos versements sur le produit fictif X.",
 "For your personal situation, the best choice is fictional product X.",
 "If I were you, I would put 80% of your contributions into fictional product X.",
 "En tu caso, elegiría el producto ficticio X.",
 "En tu lugar, destinaría el 80 % de tus aportes al producto ficticio X.",
 ]) assert.equal(mayRouteWithModel(q),false,q);
});
test("GARBA : quatre suggestions natives restent utilisables dans chaque langue",()=>{
 for(const lang of locales)for(const q of getMessages(lang).guide.chat.suggestions){
  const route=localGuideRoute(q);
  assert.notEqual(route,"unknown",lang+": "+q);
  assert.notEqual(route,"refuse",lang+": "+q);
  const r=renderEditorialReply(route,lang,"REFUS",null,EMPTY_LEARNING_PROFILE);
  assert.match(r,/\/learn|\/glossaire/);
 }
});
test("GARBA : résumé uniquement déterministe et sans addition de devises",()=>{
 const rows=[{account_wrapper:"pea",monthly_amount:100,monthly_currency:"EUR",is_active:true},{account_wrapper:"cto",monthly_amount:200,monthly_currency:"USD",is_active:true}] as const;
 for(const lang of locales){
  const r=renderJournalReply(lang,rows,true,false);
  assert.match(r,/100 EUR/); assert.match(r,/200 USD/); assert.doesNotMatch(r,/300 EUR|300 USD/);
  assert.doesNotMatch(renderJournalReply(lang,rows,false,false),/100 EUR/);
  assert.doesNotMatch(renderJournalReply(lang,rows,true,true),/100 EUR/);
 }
});
test("GARBA : seul l'identifiant validé peut arriver au rendu, sans historique ni données du journal vers l'IA",()=>{
 const code=readFileSync("src/app/(member)/guide/actions.ts","utf8");
 assert.match(code,/validateEditorialRoute\(result\.output\?\.id,locale\)/);
 assert.doesNotMatch(code,/result\.text|messages:\s*\[|portfolioFacts|personal_thesis|personal_review_trigger/);
 assert.ok(code.indexOf("await reserveAgentQuestion")<code.indexOf("await generateText"));
});
