import "server-only";
import { createHash } from "node:crypto";
import { optionalServerEnv } from "@/lib/env.server";
import { getRedis } from "@/lib/connectors/redis";
import { captureError } from "@/lib/connectors/monitoring";
import reference from "../../../data/reference/actions-us.json";
import initial from "../../../data/market/sec-initial.json";
import { isSnapshot, issuersFromReference, researchBatch, type ResearchSnapshot } from "./research";
import { fetchSecSubmissions } from "./sec-client";

// Preview cannot contaminate the production cache or another preview branch.
// No personal identifiers or portfolio records are in the shared snapshot.
function prefix() {
  const scope=process.env.VERCEL_ENV==="production"?"production":process.env.VERCEL_ENV==="preview"
    ? `preview:${createHash("sha256").update(process.env.VERCEL_GIT_COMMIT_REF??"unknown").digest("hex").slice(0,16)}` : "development";
  return `ah:market:v1:${scope}`;
}
export function marketResearchEnabled() {
  return optionalServerEnv("MARKET_RESEARCH_ENABLED")==="true";
}
export async function loadMarketSnapshot(): Promise<ResearchSnapshot|null> {
  const fallback=isSnapshot(initial)?initial:null;
  if(!marketResearchEnabled()) return fallback;
  try {
    const redis=getRedis();
    if(redis.kind!=="upstash"&&process.env.NODE_ENV==="production") return fallback;
    const raw=await redis.exec<string|null>(["GET",`${prefix()}:research`]);
    if(!raw) return fallback;
    const snapshot:unknown=JSON.parse(raw);
    return isSnapshot(snapshot)?snapshot:fallback;
  } catch(e) { captureError(e,{where:"market.snapshot"}); return fallback; }
}
export async function runMarketResearch():Promise<Record<string,unknown>> {
  if(!marketResearchEnabled()) return {skipped:"market_research_disabled"};
  const contact=optionalServerEnv("MARKET_RESEARCH_CONTACT");
  if(!contact) return {skipped:"sec_contact_missing"};
  const redis=getRedis();
  if(redis.kind!=="upstash") return {skipped:"shared_cache_required"};
  // One bounded attempt per 15 min across concurrent invocations, including a failure.
  // Never run an external fetch if the shared lock cannot be obtained.
  const lock=await redis.exec<string|null>(["SET",`${prefix()}:budget-window`,"1","NX","EX",900]);
  if(lock!=="OK") return {skipped:"research_rate_limited"};
  const raw=await redis.exec<string|null>(["GET",`${prefix()}:research`]);
  const parsed:unknown=raw?JSON.parse(raw):null;
  const previous=isSnapshot(parsed)?parsed:isSnapshot(initial)?initial:null;
  const issuers=issuersFromReference(reference);
  const snapshot=await researchBatch({issuers,previous,getSubmissions:async issuer=>{
    await new Promise(resolve=>setTimeout(resolve,250)); // <=4 requests/sec, usually much less
    return fetchSecSubmissions(issuer,contact);
  }});
  await redis.exec(["SET",`${prefix()}:research`,JSON.stringify(snapshot),"EX",7*86400]);
  return {scanned:snapshot.succeeded+snapshot.failed,succeeded:snapshot.succeeded,failed:snapshot.failed,filings:snapshot.filings.length,nextCursor:snapshot.cursor};
}

/** License-gated sample quote sync. No cost or API call if no configured source.
 * Uses a fixed pilot set, not unbounded visitor requests. The portfolio module
 * can later request a prioritized set after data rights and quota review.
 */
export async function runLicensedMarketQuotes():Promise<Record<string,unknown>> {
  const {getMarketProvider}=await import("@/lib/connectors/market-data");
  const {createSupabaseAdminClient}=await import("@/lib/supabase/admin");
  const {selectMarketQuote,PILOT_SYMBOLS}=await import("./research");
  const results:Record<string,unknown>={};
  for(const feed of ["eu_etf","equities","brvm"] as const) {
    const provider=getMarketProvider(feed);
    if(!provider.isConfigured()){results[feed]={skipped:"no_approved_provider"};continue;}
    const redis=getRedis();
    if(redis.kind!=="upstash"){results[feed]={skipped:"shared_cache_required"};continue;}
    const lock=await redis.exec<string|null>(["SET",`${prefix()}:quote-window:${feed}`,"1","NX","EX",900]);
    if(lock!=="OK"){results[feed]={skipped:"quote_rate_limited"};continue;}
    const db=createSupabaseAdminClient();
    const market=feed==="eu_etf"?"EU":feed==="equities"?"US":"BRVM";
    // The existing EU reference often lacks a vendor ticker; never guess one from a name.
    let query=db.from("reference_instruments").select("id,isin,ticker,venue_mic,currency").eq("market",market).eq("is_active",true).not("ticker","is",null);
    if(feed==="equities")query=query.in("ticker",[...PILOT_SYMBOLS]);
    const {data,error}=await query.order("ticker").limit(3);
    if(error){results[feed]={failed:"reference_lookup"};continue;}
    const targets=(data??[]).flatMap(row=> {
      if(!row.ticker||!["EUR","USD","XOF"].includes(row.currency)||!row.venue_mic)return [];
      return [{id:row.id,isin:row.isin,ticker:row.ticker,venueMic:row.venue_mic,currency:row.currency as "EUR"|"USD"|"XOF"}];
    });
    const quotes=await provider.fetchQuotes(targets);
    const rights=[{id:provider.name,canCalculate:true,canDisplay:true,authorizedCadences:["realtime","delayed","close"] as const,allowedOrigin:"https://api.twelvedata.com"}];
    const valid=targets.flatMap(target=>{
      const quote=selectMarketQuote({instrumentId:target.id,currency:target.currency},quotes,rights);
      return quote?[quote]:[];
    });
    // Preserve previously fetched valid samples (each retains its own timestamp).
    for(const quote of valid){
      const key=`${prefix()}:quote:${quote.instrumentId}`;
      const oldRaw=await redis.exec<string|null>(["GET",key]);
      const old=oldRaw?JSON.parse(oldRaw):null;
      const best=selectMarketQuote({instrumentId:quote.instrumentId,currency:quote.currency},old?[old,quote]:[quote],rights);
      if(best)await redis.exec(["SET",key,JSON.stringify(best),"EX",7*86400]);
    }
    results[feed]={provider:provider.name,requested:targets.length,verified:valid.length};
  }
  return results;
}
