"use server";

import { createHash } from "node:crypto";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/env.public";
import { clientIp, rateLimit } from "@/lib/connectors/rate-limit";
import { captureWarning } from "@/lib/connectors/monitoring";
import { safeNextPath } from "@/lib/safe-redirect";
import type { ActionState } from "@/lib/actions";
import { getLocale } from "@/lib/i18n/server";

const schema = z.object({
  email: z.email("Adresse e-mail invalide").max(254),
  next: z.string().optional(),
});

/** Connexion par lien magique. Réponse identique que le compte existe ou non (anti-énumération). */
export async function requestMagicLink(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = schema.safeParse({ email: formData.get("email"), next: formData.get("next") ?? undefined });
  if (!parsed.success) return { ok: false, message: "Adresse e-mail invalide." };

  const email = parsed.data.email.trim().toLowerCase();
  const emailKey = createHash("sha256").update(email).digest("hex").slice(0, 32);
  const ip = await clientIp();

  const [byIp, byEmail] = await Promise.all([rateLimit("login", `ip:${ip}`), rateLimit("login", `email:${emailKey}`)]);
  if (!byIp.allowed || !byEmail.allowed) {
    return { ok: false, message: "Trop de tentatives. Réessayez dans quelques minutes." };
  }

  const next = safeNextPath(parsed.data.next);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${publicEnv.appUrl}/auth/callback?next=${encodeURIComponent(next)}`,
      shouldCreateUser: true,
      // Langue du visiteur : reprise par handle_new_user() à la création du compte (migration 007)
      // et disponible dans les modèles d'e-mail Supabase via {{ .Data.locale }}.
      data: { locale: await getLocale() },
    },
  });
  if (error) captureWarning("signInWithOtp a échoué", { status: error.status, code: error.code });

  return { ok: true, message: "Si cette adresse est valide, un lien de connexion vient de vous être envoyé." };
}
