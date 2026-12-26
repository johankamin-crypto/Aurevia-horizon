import "server-only";
import { optionalServerEnv } from "@/lib/env.server";
import { fetchTwelveQuote } from "@/lib/market/twelve-data";
import type { MarketQuote, Currency } from "@/lib/market/research";

/** Server-side quote connectors. No scraping. No external quote request without
 * an explicit source/rights/budget decision. All unavailable values remain null. */
export type MarketFeed="eu_etf"|"equities"|"brvm";
export type QuoteTarget={id:string;isin:string|null;ticker:string|null;venueMic:string;currency:Currency};
export interface MarketDataProvider {
  readonly feed:MarketFeed;
  readonly name:string;
  isConfigured():boolean;
  fetchQuotes(assets:ReadonlyArray<QuoteTarget>):Promise<MarketQuote[]>;
}
class NotConfiguredProvider implements MarketDataProvider {
  readonly name="none";
  constructor(readonly feed:MarketFeed){}
  isConfigured(){return false;}
  async fetchQuotes(){return [];}
}
type Env=Parameters<typeof optionalServerEnv>[0];
const CONFIG:Record<MarketFeed,{provider:Env;key:Env;license:Env;cadence:Env;currency:Currency}>={
  eu_etf:{provider:"MARKET_EU_ETF_PROVIDER",key:"MARKET_EU_ETF_API_KEY",license:"MARKET_EU_ETF_LICENSE_APPROVED",cadence:"MARKET_EU_ETF_CADENCE",currency:"EUR"},
  equities:{provider:"MARKET_EQUITIES_PROVIDER",key:"MARKET_EQUITIES_API_KEY",license:"MARKET_EQUITIES_LICENSE_APPROVED",cadence:"MARKET_EQUITIES_CADENCE",currency:"USD"},
  brvm:{provider:"MARKET_BRVM_PROVIDER",key:"MARKET_BRVM_API_KEY",license:"MARKET_BRVM_LICENSE_APPROVED",cadence:"MARKET_BRVM_CADENCE",currency:"XOF"},
};
class TwelveProvider implements MarketDataProvider {
  readonly name="twelve-data";
  constructor(readonly feed:MarketFeed,private readonly key:string,private readonly cadence:"realtime"|"delayed",private readonly currency:Currency){}
  isConfigured(){return true;}
  async fetchQuotes(assets:ReadonlyArray<QuoteTarget>) {
    const results:MarketQuote[]=[];
    for(const a of assets.slice(0,3)) {
      if(!a.ticker||a.currency!==this.currency)continue;
      try{
        const q=await fetchTwelveQuote({instrumentId:a.id,ticker:a.ticker,venueMic:a.venueMic,currency:a.currency},this.key,true,this.cadence);
        if(q)results.push(q);
      }catch{ /* no fabricated or substitute quote */ }
    }
    return results;
  }
}
export function getMarketProvider(feed:MarketFeed):MarketDataProvider {
  const c=CONFIG[feed];
  const key=optionalServerEnv(c.key),cadence=optionalServerEnv(c.cadence);
  // BRVM's own commercial feed requires a separate integration/contract.
  if(feed!=="brvm"&&optionalServerEnv("MARKET_QUOTES_ENABLED")==="true"&&optionalServerEnv(c.license)==="true"&&
      optionalServerEnv(c.provider)==="twelve-data"&&key&&key.toLowerCase()!=="demo"&&(cadence==="realtime"||cadence==="delayed")) {
    return new TwelveProvider(feed,key,cadence,c.currency);
  }
  return new NotConfiguredProvider(feed);
}
