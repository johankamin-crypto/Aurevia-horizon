import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { assertSupabasePublicEnv } from "@/lib/env.public";
import { requireServerEnv } from "@/lib/env.server";

/**
 * Client SERVICE ROLE — contourne la RLS.
 * Usage strictement limité : webhook Stripe, tâches cron, moteurs de fond.
 * Jamais pour servir une page à un utilisateur (utiliser createSupabaseServerClient).
 */
let adminClient: SupabaseClient | null = null;

export function createSupabaseAdminClient(): SupabaseClient {
  if (adminClient) return adminClient;
  const { url } = assertSupabasePublicEnv();
  adminClient = createClient(url, requireServerEnv("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return adminClient;
}
