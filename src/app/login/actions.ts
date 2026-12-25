"use server";

import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { optionalServerEnv } from "@/lib/env.server";
import { publicEnv } from "@/lib/env.public";
import { clientIp, rateLimit } from "@/lib/connectors/rate-limit";
import { captureWarning } from "@/lib/connectors/monitoring";
import { safeNextPath } from "@/lib/safe-redirect";
import type { ActionState } from "@/lib/actions";
import { LEGAL_UPDATED_AT } from "@/lib/legal/version";
import { getI18n, getLocale } from "@/lib/i18n/server";

const schema = z.object({
  email: z.email("Adresse e-mail invalide").max(254),
  next: z.string().optional(),
});

/** Connexion par lien magique. Réponse identique que le compte existe ou non (anti-énumération). */
export async function requestMagicLink(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t } = await getI18n();
  if(formData.get("adult_terms")!==LEGAL_UPDATED_AT) return {ok:false,message:t.common.login.termsRequired};
  const parsed = schema.safeParse({ email: formData.get("email"), next: formData.get("next") ?? undefined });
  if (!parsed.success) return { ok: false, message: "Adresse e-mail invalide." };

  const email = parsed.data.email.trim().toLowerCase();
  const emailKey = createHash("sha256").update(email).digest("hex").slice(0, 32);
  const ip = await clientIp();

  const [byIp, byEmail] = await Promise.all([rateLimit("loginIp", ip), rateLimit("login", `email:${emailKey}`)]);
  if (!byIp.allowed || !byEmail.allowed) {
    return { ok: false, message: "Trop de tentatives. Réessayez dans quelques minutes." };
  }

  // Le lien sert à la première connexion et au mot de passe oublié : il mène toujours
  // au choix du mot de passe, puis à la page demandée.
  const next = `/account/password?next=${encodeURIComponent(safeNextPath(parsed.data.next))}`;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${publicEnv.appUrl}/auth/callback?next=${encodeURIComponent(next)}`,
      shouldCreateUser: optionalServerEnv("PUBLIC_SIGNUP_ENABLED")==="true",
      // Langue du visiteur : reprise par handle_new_user() à la création du compte (migration 007)
      // et disponible dans les modèles d'e-mail Supabase via {{ .Data.locale }}.
      data: { locale: await getLocale(), declared_adult: true, declared_terms_version: LEGAL_UPDATED_AT },
    },
  });
  if (error) captureWarning("signInWithOtp a échoué", { status: error.status, code: error.code });

  return { ok: true, message: "Si cette adresse est valide, un lien de connexion vient de vous être envoyé." };
}

/**
 * Mot de passe oublié : envoie un lien à usage unique qui ouvre directement le choix
 * d'un nouveau mot de passe. Ne crée jamais de compte. Réponse identique que le compte
 * existe ou non (anti-énumération) ; mêmes limites de débit que la connexion.
 */
export async function requestPasswordReset(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = schema.safeParse({ email: formData.get("email"), next: formData.get("next") ?? undefined });
  if (!parsed.success) return { ok: false, message: "Adresse e-mail invalide." };

  const email = parsed.data.email.trim().toLowerCase();
  const emailKey = createHash("sha256").update(email).digest("hex").slice(0, 32);
  const ip = await clientIp();

  const [byIp, byEmail] = await Promise.all([rateLimit("loginIp", ip), rateLimit("login", `email:${emailKey}`)]);
  if (!byIp.allowed || !byEmail.allowed) {
    return { ok: false, message: "Trop de tentatives. Réessayez dans quelques minutes." };
  }

  const next = `/account/password?next=${encodeURIComponent(safeNextPath(parsed.data.next))}`;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${publicEnv.appUrl}/auth/callback?next=${encodeURIComponent(next)}`,
      shouldCreateUser: false,
    },
  });
  // Adresse inconnue : Supabase refuse (4xx) — volontairement silencieux pour ne rien révéler.
  if (error && error.status && error.status >= 500) {
    captureWarning("requestPasswordReset a échoué", { status: error.status, code: error.code });
  }

  return { ok: true, message: "Si un compte existe pour cette adresse, un lien pour choisir un nouveau mot de passe vient de vous être envoyé." };
}

const passwordSchema = z.object({
  email: z.email("Adresse e-mail invalide").max(254),
  password: z.string().min(1).max(200),
  next: z.string().optional(),
});

/** Connexion par e-mail et mot de passe. Message identique quelle que soit la cause (anti-énumération). */
export async function signInWithPassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = passwordSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });
  if (!parsed.success) return { ok: false, message: "E-mail ou mot de passe incorrect." };

  const email = parsed.data.email.trim().toLowerCase();
  const emailKey = createHash("sha256").update(email).digest("hex").slice(0, 32);
  const ip = await clientIp();
  const [byIp, byEmail] = await Promise.all([rateLimit("loginIp", ip), rateLimit("login", `email:${emailKey}`)]);
  if (!byIp.allowed || !byEmail.allowed) {
    return { ok: false, message: "Trop de tentatives. Réessayez dans quelques minutes." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password: parsed.data.password });
  if (error) {
    if (error.status && error.status >= 500) captureWarning("signInWithPassword a échoué", { status: error.status, code: error.code });
    return { ok: false, message: "E-mail ou mot de passe incorrect." };
  }
  redirect(safeNextPath(parsed.data.next));
}
