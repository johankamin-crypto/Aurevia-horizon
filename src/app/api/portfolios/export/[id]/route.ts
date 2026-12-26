import { z } from "zod";
import { getCurrentUserId } from "@/lib/auth/session";
import { listPortfolioSummaries,getPortfolioDetail } from "@/lib/portfolios/queries";
import { portfoliosEnabled } from "@/lib/portfolios/enabled";
import { exportPortfolioTransactions } from "@/lib/portfolios/csv";
export const dynamic="force-dynamic";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  if(!portfoliosEnabled()) return new Response(null,{status:404});
  if(!await getCurrentUserId()) return new Response(null,{status:401,headers:{"Cache-Control":"no-store"}});
  const {id}=await params;
  if(!z.uuid().safeParse(id).success) return new Response(null,{status:404});
  try {
    const accounts=await listPortfolioSummaries();
    const account=accounts.find(p=>p.id===id);
    if(!account) return new Response(null,{status:404});
    const detail=await getPortfolioDetail(id);
    if(!detail) return new Response(null,{status:404});
    return new Response(exportPortfolioTransactions(detail.transactions,account.currency),{headers:{
      "Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="horizon-portfolio.csv"',
      "Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"
    }});
  } catch {return new Response(null,{status:503,headers:{"Cache-Control":"no-store"}});}
}
