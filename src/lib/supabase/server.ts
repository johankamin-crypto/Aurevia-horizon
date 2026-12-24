import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { assertSupabasePublicEnv } from "@/lib/env.public";
import { withTimeout } from "@/lib/connectors/resilience";

/** Délai maximal d'un appel à Supabase depuis une page ou une action : échec rapide et propre sous charge. */
export const SUPABASE_USER_TIMEOUT_MS = 10_000;

/**
 * Client Supabase lié à la session de l'utilisateur (clé anon + JWT).
 * TOUTES les requêtes passent par la RLS : c'est le client par défaut
 * pour les pages, server actions et routes du membre ET de l'admin.
 */
export async function createSupabaseServerClient() {
  const { url, anonKey } = assertSupabasePublicEnv();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    global: { fetch: withTimeout(SUPABASE_USER_TIMEOUT_MS) },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Appelé depuis un Server Component : le rafraîchissement est fait par src/proxy.ts
        }
      },
    },
  });
}
