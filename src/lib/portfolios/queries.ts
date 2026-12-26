import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sanitizeReferenceQuery } from "@/lib/reference/identity";
import { rateLimit } from "@/lib/connectors/rate-limit";
import { portfoliosEnabled } from "./enabled";
import type { Detail, Instrument, PortfolioSummary } from "./ledger";

export async function listPortfolioSummaries(): Promise<PortfolioSummary[]> {
  if(!portfoliosEnabled()) return [];
  const db=await createSupabaseServerClient();
  const {data,error}=await db.rpc("portfolio_summary_v1");
  if(error) throw new Error("PORTFOLIO_SUMMARY_UNAVAILABLE");
  return (data??[]) as PortfolioSummary[];
}
export async function getPortfolioDetail(id:string): Promise<Detail|null> {
  const db=await createSupabaseServerClient();
  const {data,error}=await db.rpc("portfolio_detail_v1",{p_portfolio:id});
  if(error) throw new Error("PORTFOLIO_DETAIL_UNAVAILABLE");
  return (data??null) as Detail|null;
}
export async function searchPortfolioInstruments(raw:string|undefined, account:PortfolioSummary, userId:string): Promise<Instrument[]> {
  const q=sanitizeReferenceQuery(raw);
  if(!q) return [];
  if(!(await rateLimit("search",userId)).allowed) throw new Error("PORTFOLIO_SEARCH_RATE_LIMITED");
  const db=await createSupabaseServerClient();
  const market=account.currency==="USD"?"US":account.currency==="XOF"?"BRVM":"EU";
  const pattern=`"*${q}*"`;
  const {data,error}=await db.from("reference_instruments").select("id,name,ticker,isin,market")
    .eq("market",market).eq("is_active",true)
    .or(`name.ilike.${pattern},isin.ilike.${pattern},ticker.ilike.${pattern}`)
    .order("name").limit(30);
  if(error) throw new Error("PORTFOLIO_SEARCH_UNAVAILABLE");
  return (data??[]) as Instrument[];
}
