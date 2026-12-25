import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { optionalServerEnv } from "@/lib/env.server";
import { dispatchWithdrawalReceipt, withdrawalEmailEnabled } from "@/lib/withdrawal/server";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;

export async function GET(request:Request) {
  const secret=optionalServerEnv("CRON_SECRET");
  const supplied=Buffer.from(request.headers.get("authorization") ?? "");
  const expected=Buffer.from(`Bearer ${secret ?? ""}`);
  if(!secret || supplied.length!==expected.length || !timingSafeEqual(supplied,expected)) return NextResponse.json({error:"unauthorized"},{status:401});
  if(optionalServerEnv("CRON_JOBS_ENABLED")!=="true") return NextResponse.json({ok:true,skipped:"cron_jobs_disabled"});
  if(!withdrawalEmailEnabled()) return NextResponse.json({ok:true,skipped:"withdrawal_email_disabled"});
  const outcomes:Record<string,number>={};
  try {
    const started=Date.now();
    for(let i=0;i<8 && Date.now()-started<40_000;i++) {
      const result=await dispatchWithdrawalReceipt();
      if(result==="empty"||result==="disabled") break;
      outcomes[result]=(outcomes[result]??0)+1;
    }
    return NextResponse.json({ok:true,outcomes});
  } catch {
    // No contents, ids or addresses exposed in cron outputs.
    return NextResponse.json({ok:false},{status:500});
  }
}
