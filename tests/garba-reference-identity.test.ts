import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sameIdentity, identityKey, referenceHref, sanitizeReferenceQuery, safeOfficialUrl, uniqueVenues } from "../src/lib/reference/identity.ts";
import { dedupeHoldings } from "../src/lib/assets/holding-identity.ts";
import { computeOverlap, diagnose, type EtfComposition } from "../src/lib/overlap/compute.ts";
import { parseHoldingLines } from "../src/lib/assets/content.ts";
import { reference } from "../src/lib/i18n/messages/reference.ts";

test("Le référentiel versionné contient 3 730 ISIN uniques et 5 555 symboles US uniques", () => {
  const etfs = JSON.parse(readFileSync(new URL("../data/reference/etf-zone-euro.json", import.meta.url), "utf8")) as Array<{isin:string; venues:string[]; venue_mic:string}>;
  const us = JSON.parse(readFileSync(new URL("../data/reference/actions-us.json", import.meta.url), "utf8")) as Array<{ticker:string}>;
  assert.equal(etfs.length, 3730);
  assert.equal(new Set(etfs.map(e=>identityKey({market:"EU",isin:e.isin,ticker:null}))).size, etfs.length);
  assert.equal(us.length,5555);
  assert.equal(new Set(us.map(e=>identityKey({market:"US",isin:null,ticker:e.ticker}))).size, us.length);
  assert.ok(etfs.every(e=>uniqueVenues(e.venues,e.venue_mic).length===new Set([e.venue_mic,...e.venues]).size));
});
test("Identité conservatrice : ISIN différent ou marché différent = jamais fusionné", () => {
  const base={market:"EU",isin:"FR0000120271",ticker:"ZZ"};
  assert.equal(sameIdentity(base,{...base,ticker:"XX"}),true);
  assert.equal(sameIdentity(base,{...base,isin:"FR0000120272"}),false);
  assert.equal(sameIdentity(base,{...base,isin:null}),false);
  assert.equal(sameIdentity({...base,market:"US",isin:null},{...base,market:"US"}),true);
  assert.equal(sameIdentity({...base,market:"US",isin:null},{...base,market:"EU"}),false);
  assert.deepEqual(uniqueVenues(["XPAR","XETA","XPAR"],"XPAR"),["XPAR","XETA"]);
  assert.equal(referenceHref("aaaaaaaa-0000-4000-8000-000000000001"),"/assets/etf/aaaaaaaa-0000-4000-8000-000000000001");
});
test("Recherche : symboles d'une lettre et pas de syntaxe PostgREST",()=>{
  assert.equal(sanitizeReferenceQuery("A"),"A");
  assert.equal(sanitizeReferenceQuery(["A"]),null);
  assert.equal(sanitizeReferenceQuery('") ,foo.*;'),"foo.");
  assert.equal(safeOfficialUrl("https://www.sec.gov/edgar/browse/?CIK=1",["www.sec.gov"],"https://www.sec.gov/"),"https://www.sec.gov/edgar/browse/?CIK=1");
  for (const raw of ["javascript:alert(1)","https://www.sec.gov.evil.test","https://www.sec.gov@evil.test","https://user@www.sec.gov","http://www.sec.gov"]) assert.equal(safeOfficialUrl(raw,["www.sec.gov"],"https://www.sec.gov/"),"https://www.sec.gov/");
});
test("Doublon vrai ignoré, poids contradictoires rendus inconnus, classes distinctes conservées",()=>{
  const a={name:"Société",isin:"FR0000120271",weight_pct:10};
  const b={...a,name:"SOCIETE"};
  const c={...a,weight_pct:20};
  const d={...a,isin:"FR0000120272"};
  assert.deepEqual(dedupeHoldings([a,b,d]).items,[a,d]);
  assert.equal(dedupeHoldings([a,c]).items[0]?.weight_pct,null);
  assert.equal(dedupeHoldings([{name:"三星",weight_pct:3},{name:"腾讯",weight_pct:4}]).items.length,2);
  assert.match(parseHoldingLines("Société A | 5 | FR0000120271\nSociété A copie | 5 | FR0000120271").errors.join(),/dupliquées/);
  const x:EtfComposition={assetId:"a", name:"A",isDemo:true,asOf:"2026-12-01",holdings:[a,b]};
  const y:EtfComposition={...x,assetId:"b",name:"B",holdings:[{...a,weight_pct:30}]};
  const r=computeOverlap([x,y],new Date("2026-12-26"));
  assert.equal(r.pairs[0]?.overlapPct,10);
  assert.equal(r.pairs[0]?.isLowerBound,true);
  assert.equal(r.etfs[0]?.holdingsCount,1);
  assert.equal(diagnose({...x,asOf:"2027-01-01"},new Date("2026-12-26")).status,"unavailable");
});
test("Identités et limites de données traduites FR/EN/ES",()=>{
  for (const locale of ["fr","en","es"] as const) {
    assert.ok(reference[locale].identityTitle);
    assert.ok(reference[locale].analysisPending);
    assert.ok(reference[locale].noQuote);
    assert.ok(reference[locale].peaUnknown);
  }
});
