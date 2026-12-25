"use server";

import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function markWithdrawalReviewed(data:FormData):Promise<void> {
  await requireAdmin();
  const id=data.get("id");
  if(typeof id!=="string"||! /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return;
  const db=await createSupabaseServerClient();
  // Only a human review marker. No Stripe cancellation, refund, or change in rights.
  const result=await db.from("withdrawal_requests").update({reviewed_at:new Date().toISOString()}).eq("id",id).is("reviewed_at",null);
  if(result.error) throw new Error("Impossible de marquer cette déclaration.");
  revalidatePath("/admin/retractations");
}
