import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isTransientAuthError, withTimeout } from "@/lib/connectors/resilience";

/** Le proxy passe sur chaque page : un service d'authentification lent ne doit jamais bloquer le site. */
const PROXY_AUTH_TIMEOUT_MS = 4_000;

/**
 * Proxy Next.js 16 (ex-middleware) :
 *  1. rafraîchit la session Supabase (cookies) à chaque requête ;
 *  2. redirige les visiteurs non connectés hors des zones privées (confort UX).
 * La VRAIE barrière reste côté serveur (requireUser/requireAdmin) + RLS.
 */
const PRIVATE_PREFIXES = ["/portefeuilles", "/dashboard", "/assets", "/journal", "/overlap", "/learn", "/formation", "/guide", "/immobilier", "/questionnaire", "/onboarding", "/account", "/upgrade", "/admin"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return response;

  const supabase = createServerClient(url, anonKey, {
    global: { fetch: withTimeout(PROXY_AUTH_TIMEOUT_MS) },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });

  // getClaims() vérifie la signature du JWT (JWKS en cache) : pas d'appel réseau
  // systématique à Supabase Auth — important pour tenir 20 000 utilisateurs.
  let isAuthenticated = false;
  try {
    const { data, error } = await supabase.auth.getClaims();
    // Panne passagère ou délai dépassé du service d'authentification : on ne déconnecte personne,
    // la page décide côté serveur (requireUser) et le membre n'est pas renvoyé vers la connexion à tort.
    if (error && isTransientAuthError(error)) return response;
    isAuthenticated = Boolean(data?.claims?.sub);
  } catch (error) {
    if (isTransientAuthError(error)) return response;
    throw error;
  }

  const { pathname } = request.nextUrl;
  if (!isAuthenticated && PRIVATE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = `?next=${encodeURIComponent(`${pathname}${request.nextUrl.search}`)}`; // filtres et ?asset= conservés
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: [
    // Tout sauf assets statiques et webhooks (le webhook Stripe n'a pas de session)
    "/((?!_next/static|_next/image|favicon.ico|api/webhooks|api/cron|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
