import { NextResponse, type NextRequest } from "next/server";
import { optionalServerEnv } from "@/lib/env.server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { verifyUnsubscribeToken } from "@/lib/alerts/unsubscribe";
import { captureError } from "@/lib/connectors/monitoring";
import { clientIp, rateLimit } from "@/lib/connectors/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Désabonnement en un clic (RFC 8058) : POST depuis la messagerie (List-Unsubscribe-Post)
 * ou depuis la page /desabonnement. Jamais en GET : un antivirus qui « visite » les liens
 * d'un e-mail ne doit pas désabonner le membre à son insu.
 */
export async function POST(request: NextRequest) {
  const secret = optionalServerEnv("EMAIL_UNSUBSCRIBE_SECRET");
  if (!secret) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const rl = await rateLimit("unsubscribe", await clientIp());
  if (!rl.allowed) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

  const u = request.nextUrl.searchParams.get("u");
  const t = request.nextUrl.searchParams.get("t");
  if (!verifyUnsubscribeToken(u, t, secret)) return NextResponse.json({ error: "invalid_token" }, { status: 400 });

  const { error } = await createSupabaseAdminClient().rpc("set_email_opt_out", { p_user_id: u, p_opt_out: true });
  if (error && !/AUREVIA_NOT_FOUND/.test(error.message)) {
    captureError(error, { route: "email-unsubscribe" });
    return NextResponse.json({ error: "unavailable" }, { status: 500 });
  }

  // Depuis la page : retour à la page avec confirmation ; depuis la messagerie : 200 simple
  if (request.headers.get("content-type")?.includes("application/x-www-form-urlencoded")) {
    const body = await request.text();
    if (!body.includes("List-Unsubscribe=One-Click")) {
      const l = request.nextUrl.searchParams.get("l");
      const lang = l && /^(fr|en|es)$/.test(l) ? `&l=${l}` : "";
      return NextResponse.redirect(new URL(`/desabonnement?done=1${lang}`, request.nextUrl.origin), { status: 303 });
    }
  }
  return NextResponse.json({ unsubscribed: true });
}
