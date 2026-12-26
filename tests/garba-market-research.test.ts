import {test} from "node:test";
import assert from "node:assert/strict";
import {batchAt,issuersFromReference,parseSecFilings,mergeFilings,researchBatch,isSnapshot,selectMarketQuote,type MarketQuote,type SourceRights} from "../src/lib/market/research.ts";
import {fetchSecSubmissions} from "../src/lib/market/sec-client.ts";
const issuer={ticker:"AAPL",name:"Apple Inc.",cik:"0000320193"};
const ref={ticker:"AAPL",name:"Apple Inc.",venue_mic:"XNAS",source_url:"https://www.sec.gov/edgar/browse/?CIK=320193",data_as_of:"2026-12-23"};
const payload={cik:"0000320193",filings:{recent:{form:["10-K","8-K","10-Q","4"],accessionNumber:["0000320193-26-000001","0000320193-26-000002","0000320193-26-000001","0000320193-26-000004"],filingDate:["2026-12-20","2027-01-02","2026-12-24","2026-12-21"],reportDate:["2026-09-30","","2026-09-30",""]}}};
test("official SEC reference identity only, deduplicated and prioritised",()=>{
 const items=issuersFromReference([{...ref,ticker:"ZZZ",source_url:"https://www.sec.gov/edgar/browse/?CIK=999"},ref,ref,{...ref,source_url:"https://evil.invalid/?CIK=320193"}]);assert.equal(items.length,2);assert.equal(items[0]!.ticker,"AAPL");assert.equal(batchAt(items,1,100).batch.length,1);assert.equal(batchAt(items,1).next,0);
});
test("SEC filings reject future rows, duplicates, forms outside watch and build official links",()=>{
 const f=parseSecFilings(payload,issuer,"2026-12-26");assert.equal(f.length,1);assert.equal(f[0]!.form,"10-K");assert.match(f[0]!.url,/^https:\/\/www.sec.gov\/Archives\/edgar\/data\/320193\//);
 assert.throws(()=>parseSecFilings({...payload,cik:"1"},issuer,"2026-12-26"));assert.equal(mergeFilings(f,f).length,1);
});
test("batch failure is visible and previous facts retained, cursor advances",async()=>{
 const first=await researchBatch({issuers:[issuer],getSubmissions:async()=>payload,now:new Date("2026-12-26T01:00:00Z")});
 assert.equal(first.succeeded,1);assert.equal(first.failed,0);assert.ok(isSnapshot(first));
 const next=await researchBatch({issuers:[issuer],previous:first,getSubmissions:async()=>{throw new Error("offline")},now:new Date("2026-12-26T02:00:00Z")});
 assert.equal(next.failed,1);assert.equal(next.succeeded,0);assert.deepEqual(next.filings,first.filings);
 assert.equal(isSnapshot({...first,filings:[{...first.filings[0],url:"https://evil.invalid"}]}),false);
});
test("only licensed calculation/display quotes with matching identity, currency and timestamp may value",()=>{
 const r:SourceRights={id:"authorized",canCalculate:true,canDisplay:true,authorizedCadences:["delayed","close","realtime"],allowedOrigin:"https://example.com"};
 const q:MarketQuote={instrumentId:"asset-1",price:25,currency:"EUR",asOf:"2026-12-25T18:00:00Z",receivedAt:"2026-12-25T18:01:00Z",sourceId:"authorized",sourceUrl:"https://example.com/quote",cadence:"close"};
 const target={instrumentId:"asset-1",currency:"EUR" as const};const now=Date.parse("2026-12-26T00:00:00Z");
 assert.deepEqual(selectMarketQuote(target,[q],[r],now),q);
 assert.equal(selectMarketQuote(target,[q],[{...r,canCalculate:false}],now),null);
 assert.equal(selectMarketQuote(target,[{...q,currency:"USD"},{...q,price:0},{...q,sourceUrl:"https://example.com.evil.invalid"},{...q,asOf:"2026-12-27T00:00:00Z"}],[r],now),null);
 const fresh={...q,cadence:"delayed" as const,asOf:"2026-12-25T19:00:00Z",receivedAt:"2026-12-25T19:15:00Z"};
 assert.deepEqual(selectMarketQuote(target,[q,fresh],[r],now),fresh);
 assert.equal(selectMarketQuote(target,[q],[r],now+8*86400_000),null);
});
test("SEC uses only fixed official host, JSON, contact, no redirect, no key",async()=>{
 const fetcher:typeof fetch=async(url,init)=>{assert.equal(url,"https://data.sec.gov/submissions/CIK0000320193.json");assert.equal(init?.redirect,"error");assert.match(new Headers(init?.headers).get("User-Agent")??"",/test@example.com/);assert.equal(new Headers(init?.headers).has("Authorization"),false);return new Response(JSON.stringify(payload),{headers:{"content-type":"application/json"}});};
 assert.deepEqual(await fetchSecSubmissions(issuer,"test@example.com",fetcher),payload);
 await assert.rejects(fetchSecSubmissions(issuer,"invalid",fetcher));
 await assert.rejects(fetchSecSubmissions(issuer,"test@example.com",async()=>new Response("blocked",{status:429})));
});

import {parseTwelveQuote,fetchTwelveQuote} from "../src/lib/market/twelve-data.ts";
test("quote adapter requires explicit licence, actual last quote timestamp and matching market/currency",async()=>{
 const target={instrumentId:"ref-aapl",ticker:"AAPL",venueMic:"XNAS",currency:"USD" as const};
 const now=new Date("2026-12-26T00:00:00Z");
 const raw={symbol:"AAPL",mic_code:"XNGS",currency:"USD",last_quote_at:Math.floor(now.getTime()/1000)-30,close:"100.25",is_market_open:true};
 assert.equal(parseTwelveQuote(raw,target,"realtime",now)?.cadence,"realtime");
 assert.equal(parseTwelveQuote(raw,target,"delayed",now)?.cadence,"delayed");
 assert.equal(parseTwelveQuote({...raw,mic_code:"XNYS"},target,"realtime",now),null);
 assert.equal(parseTwelveQuote({...raw,currency:"EUR"},target,"realtime",now),null);
 assert.equal(parseTwelveQuote({...raw,last_quote_at:null},target,"realtime",now),null);
 assert.equal(parseTwelveQuote({...raw,is_market_open:false},target,"realtime",now)?.cadence,"close");
 let requests=0;
 const get:typeof fetch=async(url,init)=>{requests++;assert.equal(new URL(String(url)).origin,"https://api.twelvedata.com");assert.equal(new URL(String(url)).searchParams.has("apikey"),false);assert.equal(new Headers(init?.headers).get("Authorization"),"apikey unit-test");return new Response(JSON.stringify(raw));};
 assert.equal(await fetchTwelveQuote(target,"demo",true,"realtime",get,()=>now),null);
 assert.equal(await fetchTwelveQuote(target,"unit-test",false,"realtime",get,()=>now),null);
 assert.equal(requests,0);
 assert.equal((await fetchTwelveQuote(target,"unit-test",true,"realtime",get,()=>now))?.price,100.25);
 assert.equal(requests,1);
});
