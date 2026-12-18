import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { getCurrentProfile } from "@/lib/auth/session";
import { LOCALE_COOKIE, resolveLocale, type Locale } from "./config";
import { getMessages, type Messages } from "./messages";

/**
 * Langue de la requête en cours (une seule résolution par requête grâce à cache()).
 * Profil > cookie > Accept-Language > fr. Aucun appel externe : lecture du profil
 * déjà mise en cache par getCurrentProfile().
 */
export const getLocale = cache(async (): Promise<Locale> => {
  const [profile, cookieStore, headerStore] = await Promise.all([getCurrentProfile().catch(() => null), cookies(), headers()]);
  return resolveLocale({
    profileLocale: profile?.locale ?? null,
    cookie: cookieStore.get(LOCALE_COOKIE)?.value ?? null,
    acceptLanguage: headerStore.get("accept-language"),
  }).locale;
});

export async function getI18n(): Promise<{ locale: Locale; t: Messages }> {
  const locale = await getLocale();
  return { locale, t: getMessages(locale) };
}
