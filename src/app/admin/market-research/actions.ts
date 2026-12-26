"use server";
import { requireAdmin } from "@/lib/auth/session";
import { runMarketResearch } from "@/lib/market/service";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export async function refreshResearch() {
  await requireAdmin();
  let status="failed";
  try{
    const result=await runMarketResearch();
    status=result.skipped?"skipped":Number(result.succeeded)>0?"ok":"failed";
  }catch{status="failed";}
  revalidatePath("/marches");revalidatePath("/admin/market-research");
  redirect(`/admin/market-research?status=${status}`);
}
