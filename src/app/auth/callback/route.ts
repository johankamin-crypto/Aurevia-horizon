import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/safe-redirect";
import { isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";

const OTP_TYPES: EmailOtpType[] = ["magiclink", "email", "signup", "recovery", "invite", "email_change"];

/** Retour du lien magique : échange PKCE (code) ou vérification token_hash. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const supabase = await createSupabaseServerClient();
  let ok = false;

  if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    ok = !error;
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
  }

  if (ok) {
    // Langue choisie avant connexion (cookie) : enregistrée sur le profil si celui-ci n'en a pas encore.
    // Une seule écriture conditionnelle par connexion ; un échec n'empêche jamais la connexion.
    const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
    if (isLocale(cookieLocale)) {
      const { data } = await supabase.auth.getClaims();
      const userId = data?.claims?.sub;
      if (userId) await supabase.from("profiles").update({ locale: cookieLocale }).eq("id", userId).is("locale", null);
    }
  }

  return NextResponse.redirect(new URL(ok ? next : "/login?error=link", origin));
}
