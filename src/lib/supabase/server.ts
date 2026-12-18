import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { assertSupabasePublicEnv } from "@/lib/env.public";

/**
 * Client Supabase lié à la session de l'utilisateur (clé anon + JWT).
 * TOUTES les requêtes passent par la RLS : c'est le client par défaut
 * pour les pages, server actions et routes du membre ET de l'admin.
 */
export async function createSupabaseServerClient() {
  const { url, anonKey } = assertSupabasePublicEnv();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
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
