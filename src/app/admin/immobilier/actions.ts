"use server";

import { realEstateScanEnabled } from "@/lib/agent/availability";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { captureError } from "@/lib/connectors/monitoring";
import { runRealEstateScan } from "@/lib/realestate/scan";

const STATUSES = ["draft", "published", "rejected", "archived"] as const;
const back = (status: string) => `/admin/immobilier?status=${status}`;

const saveSchema = z.object({
  id: z.uuid(),
  view: z.enum(STATUSES).catch("draft"),
  title: z.string().trim().min(1).max(200),
  location: z.string().trim().max(200),
  asset_type: z.string().trim().max(120),
  product_type: z.enum(["obligations", "immobilier_fractionne", "autre"]),
  announced_rate: z.string().trim().max(120),
  duration: z.string().trim().max(120),
  min_ticket: z.string().trim().max(120),
  summary: z.string().trim().min(1).max(2000),
  risks: z.string().max(1200),
});

/** Enregistre les corrections d'un projet. La base vérifie le rôle, recalcule l'alerte « injonction » et trace l'action. */
export async function saveRealEstateProject(formData: FormData): Promise<void> {
  await requireAdmin();
  const parsed = saveSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(`${back("draft")}&error=invalid`);
  const { id, view, risks, ...fields } = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_save_real_estate_project", {
    p_id: id,
    p_data: {
      ...fields,
      risks: risks
        .split("\n")
        .map((r) => r.trim())
        .filter(Boolean)
        .slice(0, 6),
    },
  });
  if (error) {
    captureError(error, { action: "saveRealEstateProject" });
    redirect(`${back(view)}&error=save`);
  }
  revalidatePath("/admin/immobilier");
  revalidatePath("/immobilier");
  redirect(`${back(view)}&ok=saved#p-${id}`);
}

const statusSchema = z.object({ id: z.uuid(), status: z.enum(STATUSES), view: z.enum(STATUSES).catch("draft") });

/** Publie, refuse, archive ou remet en brouillon. La publication est refusée en base si le texte contient une injonction ou aucun risque. */
export async function setRealEstateStatus(formData: FormData): Promise<void> {
  await requireAdmin();
  const parsed = statusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(`${back("draft")}&error=invalid`);
  const { id, status, view } = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_set_real_estate_status", { p_id: id, p_status: status });
  if (error) {
    const blocked = /AUREVIA_PUBLISH_BLOCKED:([a-z_]+)/.exec(error.message ?? "")?.[1];
    if (!blocked) captureError(error, { action: "setRealEstateStatus" });
    redirect(`${back(view)}&error=${blocked ?? "status"}#p-${id}`);
  }
  revalidatePath("/admin/immobilier");
  revalidatePath("/immobilier");
  redirect(`${back(view)}&ok=${status}`);
}

/** Lance le robot de repérage tout de suite (consomme du crédit IA : 2 projets nouveaux maximum par plateforme). */
export async function scanRealEstateNow(): Promise<void> {
  await requireAdmin();
  if (!realEstateScanEnabled()) redirect(`${back("draft")}&error=ai_disabled`);
  let summary = "";
  try {
    const results = await runRealEstateScan();
    summary = results.map((r) => `${r.platform}:${r.drafted}/${r.found}${r.errors ? `!${r.errors}` : ""}${r.skippedByRobots ? "-robots" : ""}`).join(",");
  } catch (error) {
    captureError(error, { action: "scanRealEstateNow" });
    redirect(`${back("draft")}&error=scan`);
  }
  revalidatePath("/admin/immobilier");
  redirect(`${back("draft")}&scan=${encodeURIComponent(summary)}`);
}
