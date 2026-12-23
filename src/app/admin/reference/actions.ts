"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { bumpNamespace, CACHE_NAMESPACES } from "@/lib/connectors/cache";
import { captureError } from "@/lib/connectors/monitoring";

const schema = z.object({
  id: z.uuid(),
  value: z.enum(["true", "false"]),
  back: z.string().max(300).regex(/^\/admin\/reference(\?[^\s]*)?$/).catch("/admin/reference"),
});

/** Marque (ou retire) l'éligibilité PEA d'un ETF du référentiel. La base vérifie le rôle et trace l'action. */
export async function setReferencePea(formData: FormData): Promise<void> {
  await requireAdmin();
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/admin/reference?error=1");
  const { id, value, back } = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_set_reference_pea", { p_id: id, p_value: value === "true" });
  if (error) {
    captureError(error, { action: "setReferencePea" });
    redirect(`${back}${back.includes("?") ? "&" : "?"}error=1`);
  }
  await bumpNamespace(CACHE_NAMESPACES.catalog);
  revalidatePath("/admin/reference");
  redirect(back);
}
