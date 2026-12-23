/**
 * Types des lignes utilisées par la Brique 1 (écrits à la main, alignés sur la migration).
 * À remplacer à terme par `npm run db:types` (types générés par la CLI Supabase).
 */
import type {
  AccountWrapper,
  AlertMode,
  AssetClass,
  Currency,
  DataStatus,
  Horizon,
  LifecycleStatus,
  LiquidityTier,
  Market,
  OnboardingPath,
  PublishedStatus,
  ReportReason,
  ReportStatus,
  ReportTargetType,
  Role,
  SubscriptionStatus,
  SubscriptionTier,
  UserLevel,
} from "@/lib/domain/enums";

export interface ProfileRow {
  id: string;
  display_name: string | null;
  role: Role;
  self_declared_level: UserLevel | null;
  effective_level: UserLevel | null;
  preferred_currency: Currency;
  timezone: string;
  subscription_tier: SubscriptionTier;
  subscription_status: SubscriptionStatus;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  created_at: string;
  onboarding_path: OnboardingPath | null;
  onboarding_chosen_at: string | null;
  express_quiz_score: number | null;
  express_quiz_at: string | null;
  email_alerts_opt_out: boolean;
  email_suppressed_at: string | null;
  email_suppression_reason: "hard_bounce" | "complaint" | null;
  /** fr | en | es ; null = non choisie (repli cookie > Accept-Language > fr) — migration 007 */
  locale: "fr" | "en" | "es" | null;
}

export interface LearningProgressRow {
  course_code: string;
  completed: boolean;
  best_score: number | null;
  last_score: number | null;
  attempts_count: number;
  last_attempted_at: string | null;
  first_completed_at: string | null;
}

export interface AssetOptionRow {
  id: string;
  name: string;
  ticker: string | null;
  asset_class: AssetClass;
  market: Market;
  currency: Currency;
  pea_eligible: boolean;
  data_as_of: string | null;
  is_demo: boolean;
}

/** Carte du catalogue (niveau liste). */
export interface AssetCardRow {
  id: string;
  isin: string | null;
  ticker: string | null;
  name: string;
  asset_class: AssetClass;
  market: Market;
  pea_eligible: boolean;
  currency: Currency;
  lifecycle_status: LifecycleStatus;
  liquidity_tier: LiquidityTier | null;
  data_as_of: string | null;
  is_demo: boolean;
  analysis_horizons: Horizon[];
  /** editorial : fiche rédigée ; reference : ligne minimale issue du référentiel ESMA */
  origin?: "editorial" | "reference";
}

export interface AssetRow extends AssetCardRow {
  source_url: string | null;
  published_status: PublishedStatus;
  created_at: string;
  updated_at: string;
}

export interface AssetDetailsRow {
  asset_id: string;
  ter_pct: number | string | null;
  replication_type: "physical" | "synthetic" | null;
  distribution_policy: "accumulating" | "distributing" | null;
  dividend_yield_gross_pct: number | string | null;
  dividend_yield_net_est_pct: number | string | null;
  withholding_tax_note: string | null;
  thesis_summary: string | null;
  key_metrics_json: unknown;
  risks_json: unknown;
  invalidation_rule: string | null;
  invalidation_status: DataStatus;
  overlap_benchmarks_json: unknown;
  last_price: number | string | null;
  last_price_as_of: string | null;
  top_holdings_json: unknown;
  top_holdings_as_of: string | null;
}

export interface AssetWithDetails extends AssetRow {
  asset_details: AssetDetailsRow | null;
}

export interface JournalEntryRow {
  id: string;
  user_id: string;
  asset_id: string;
  account_wrapper: AccountWrapper;
  horizon: Horizon;
  monthly_amount: number | string;
  monthly_currency: Currency;
  investment_day_of_month: number;
  personal_thesis: string | null;
  personal_review_trigger: string | null;
  alert_mode: AlertMode;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  assets?: Pick<AssetOptionRow, "name" | "ticker" | "market" | "is_demo"> | null;
}

export interface JournalReviewRow {
  id: string;
  journal_entry_id: string;
  period_month: string;
  note: string;
  decision_summary: string | null;
  allocated_amount_note: number | string | null;
  allocated_currency: Currency | null;
  created_at: string;
}

export interface JournalTotalRow {
  currency: Currency;
  monthly_total: number | string;
  annual_total: number | string;
  active_lines: number;
}

export interface AnomalyReportRow {
  id: string;
  reporter_id: string | null;
  target_type: ReportTargetType;
  target_id: string;
  reason: ReportReason;
  description: string | null;
  status: ReportStatus;
  created_at: string;
  resolved_at: string | null;
}

export interface AuditLogRow {
  id: number;
  admin_id: string;
  action: string;
  target_type: string;
  target_id: string | null;
  payload_json: Record<string, unknown>;
  created_at: string;
}

export interface BillingEventRow {
  id: string;
  provider: string;
  provider_event_id: string;
  event_type: string;
  status: "processing" | "processed" | "ignored" | "failed";
  processed_at: string | null;
  received_at: string;
  attempts: number;
  error_message: string | null;
}
