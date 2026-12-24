import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AccountWrapper, Currency } from "@/lib/domain/enums";

/*
 * Lectures du tableau de bord — TOUTES avec le client de session (RLS : le membre ne voit
 * que ses propres lignes). Colonnes choisies une par une : jamais la thèse personnelle,
 * jamais les colonnes techniques des alertes (erreurs d'envoi, identifiants du prestataire).
 * Aucune mise en cache partagée : ce sont des données personnelles.
 */

export interface DashboardEntry {
  id: string;
  account_wrapper: AccountWrapper;
  monthly_amount: number | string;
  monthly_currency: Currency;
  is_active: boolean;
  assets: { name: string } | null;
}

export interface DashboardReview {
  id: string;
  journal_entry_id: string;
  period_month: string;
  note: string;
}

export interface DashboardEvent {
  id: string;
  event_type: string;
  created_at: string;
  assets: { name: string } | null;
}

/** Au plus 200 lignes par membre (limite imposée en base). */
export async function listDashboardEntries(): Promise<DashboardEntry[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("investment_journal_entries")
    .select("id, account_wrapper, monthly_amount, monthly_currency, is_active, assets(name)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as DashboardEntry[];
}

export async function listLatestReviews(limit = 3): Promise<DashboardReview[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("journal_reviews")
    .select("id, journal_entry_id, period_month, note")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as DashboardReview[];
}

/** Lignes ayant déjà une note pour le mois donné (AAAA-MM-01). */
export async function reviewedEntryIds(periodMonth: string): Promise<Set<string>> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("journal_reviews").select("journal_entry_id").eq("period_month", periodMonth).limit(200);
  if (error) throw new Error(error.message);
  return new Set((data ?? []).map((r) => (r as { journal_entry_id: string }).journal_entry_id));
}

export async function listLatestEvents(limit = 5): Promise<DashboardEvent[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("alerts_log")
    .select("id, event_type, created_at, assets(name)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as DashboardEvent[];
}

export async function getLearningProfileRow() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("learning_profiles").select("knowledge, interests, situation").maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}
