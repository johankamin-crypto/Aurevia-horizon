import type { Currency, MarketQuote, QuoteCadence } from "./research.ts";
export interface TwelveTarget {instrumentId:string; ticker:string; venueMic:string; currency:Currency}
const SYMBOL=/^[A-Z0-9._-]{1,24}$/;
const MIC=/^[A-Z0-9]{4}$/;
/** NASDAQ operating MIC / segment MICs. A matching ticker alone is not enough. */
function micMatches(expected:string, actual:string) {
  return expected===actual || (expected==="XNAS"&&["XNGS","XNMS","XNCM"].includes(actual));
}
export function parseTwelveQuote(input:unknown,target:TwelveTarget,authorizedIntraday:"realtime"|"delayed",now:Date):MarketQuote|null {
  if(!input||typeof input!=="object"||Array.isArray(input))return null;
  const r=input as Record<string,unknown>;
  if(r.status==="error"||r.symbol!==target.ticker||r.currency!==target.currency||typeof r.mic_code!=="string"||!micMatches(target.venueMic,r.mic_code))return null;
  // API documents last_quote_at as last quote time; timestamp belongs to the bar opening.
  const sec=typeof r.last_quote_at==="number"?r.last_quote_at:NaN;
  if(!Number.isSafeInteger(sec)||sec<=0||sec*1000>now.getTime()||now.getTime()-sec*1000>7*86400_000)return null;
  if(typeof r.close!=="string"&&typeof r.close!=="number")return null;
  const value=Number(r.close);
  if(!Number.isFinite(value)||value<=0||typeof r.is_market_open!=="boolean")return null;
  const age=now.getTime()-sec*1000;
  // This is a sampled last quote, never an exchange tick stream or executable price.
  const cadence:QuoteCadence=r.is_market_open?(authorizedIntraday==="realtime"&&age<=60_000?"realtime":"delayed"):"close";
  return {instrumentId:target.instrumentId,price:value,currency:target.currency,asOf:new Date(sec*1000).toISOString(),receivedAt:now.toISOString(),cadence,sourceId:"twelve-data",sourceUrl:"https://api.twelvedata.com/quote"};
}
export async function fetchTwelveQuote(
  target:TwelveTarget,key:string,licensed:boolean,authorizedIntraday:"realtime"|"delayed",
  fetcher:typeof fetch=fetch,now=()=>new Date(),
):Promise<MarketQuote|null> {
  // A free demo/evaluation key must never be used by the application's publication path.
  if(!licensed||!key||key.toLowerCase()==="demo"||!SYMBOL.test(target.ticker)||!MIC.test(target.venueMic))return null;
  const url=new URL("https://api.twelvedata.com/quote");
  url.searchParams.set("symbol",target.ticker);url.searchParams.set("mic_code",target.venueMic);url.searchParams.set("interval","1min");
  const res=await fetcher(url,{headers:{Authorization:`apikey ${key}`,Accept:"application/json"},redirect:"error",cache:"no-store",signal:AbortSignal.timeout(6000)});
  if(!res.ok)return null;
  const length=Number(res.headers.get("content-length")??0);
  if(length>100_000)return null;
  const text=await res.text();
  if(text.length>100_000)return null;
  try{return parseTwelveQuote(JSON.parse(text),target,authorizedIntraday,now())}catch{return null;}
}
