/** Valeurs autorisées — miroir exact des CHECK de la migration SQL. */

export const ROLES = ["member", "subscriber", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const SUBSCRIPTION_TIERS = ["free", "investor", "pro"] as const;
export type SubscriptionTier = (typeof SUBSCRIPTION_TIERS)[number];
export type PaidTier = Exclude<SubscriptionTier, "free">;

export const SUBSCRIPTION_STATUSES = [
  "none", "active", "trialing", "past_due", "canceled", "unpaid", "incomplete", "incomplete_expired", "paused",
] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];
/** past_due = période de grâce pendant les relances de paiement Stripe */
export const ENTITLED_STATUSES: readonly SubscriptionStatus[] = ["active", "trialing", "past_due"];

export const USER_LEVELS = ["beginner", "intermediate", "advanced"] as const;
export type UserLevel = (typeof USER_LEVELS)[number];

export const CURRENCIES = ["EUR", "USD", "XOF"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const ACCOUNT_WRAPPERS = ["pea", "cto", "brvm_sgi", "other"] as const;
export type AccountWrapper = (typeof ACCOUNT_WRAPPERS)[number];

export const HORIZONS = ["long", "medium", "short"] as const;
export type Horizon = (typeof HORIZONS)[number];

export const ALERT_MODES = ["events_only", "monthly_digest", "daily_brief"] as const;
export type AlertMode = (typeof ALERT_MODES)[number];

export const REPORT_TARGET_TYPES = ["asset", "course"] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export const REPORT_REASONS = ["data_error", "broken_source", "eligibility_tax", "display_issue", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_STATUSES = ["open", "in_review", "resolved", "dismissed"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];
/** Miroir de admin_update_report_status() — la base reste l'arbitre. */
export const REPORT_TRANSITIONS: Record<ReportStatus, readonly ReportStatus[]> = {
  open: ["in_review", "dismissed"],
  in_review: ["resolved", "dismissed", "open"],
  resolved: ["open"],
  dismissed: ["open"],
};

export const ASSET_CLASSES = ["etf_pea", "equity", "brvm"] as const;
export type AssetClass = (typeof ASSET_CLASSES)[number];

export const MARKETS = ["EU", "US", "BRVM"] as const;
export type Market = (typeof MARKETS)[number];

export const LIFECYCLE_STATUSES = ["announced", "active", "suspended", "merged", "delisted"] as const;
export type LifecycleStatus = (typeof LIFECYCLE_STATUSES)[number];

export const LIQUIDITY_TIERS = ["low", "medium", "high"] as const;
export type LiquidityTier = (typeof LIQUIDITY_TIERS)[number];

export const PUBLISHED_STATUSES = ["draft", "review", "published", "archived"] as const;
export type PublishedStatus = (typeof PUBLISHED_STATUSES)[number];
/** Miroir de admin_set_asset_status(). */
export const ASSET_STATUS_TRANSITIONS: Record<PublishedStatus, readonly PublishedStatus[]> = {
  draft: ["review"],
  review: ["published", "draft"],
  published: ["archived", "review"],
  archived: ["draft"],
};

export const REPLICATION_TYPES = ["physical", "synthetic"] as const;
export const DISTRIBUTION_POLICIES = ["accumulating", "distributing"] as const;
export const DATA_STATUSES = ["verified", "estimated", "pending"] as const;
export type DataStatus = (typeof DATA_STATUSES)[number];

export const COURSE_CODES = ["0.1", "0.2", "A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type CourseCode = (typeof COURSE_CODES)[number];

export const ONBOARDING_PATHS = ["full", "express", "direct"] as const;
export type OnboardingPath = (typeof ONBOARDING_PATHS)[number];

export const LABELS = {
  wrapper: { pea: "PEA", cto: "Compte-titres (CTO)", brvm_sgi: "Compte SGI (BRVM)", other: "Autre" },
  horizon: { long: "Long terme", medium: "Moyen terme", short: "Court terme" },
  alertMode: {
    monthly_digest: "Récapitulatif mensuel (24–48 h avant)",
    events_only: "Événements uniquement",
    daily_brief: "Brief quotidien",
  },
  reportReason: {
    data_error: "Donnée erronée",
    broken_source: "Source cassée",
    eligibility_tax: "Éligibilité / fiscalité",
    display_issue: "Problème d'affichage",
    other: "Autre",
  },
  reportStatus: { open: "Ouvert", in_review: "En revue", resolved: "Résolu", dismissed: "Classé sans suite" },
  assetClass: { etf_pea: "ETF", equity: "Action / projet coté", brvm: "Action BRVM" },
  market: { EU: "Euronext / Europe", US: "États-Unis", BRVM: "BRVM" },
  lifecycle: { announced: "Annoncé", active: "Actif", suspended: "Suspendu", merged: "Fusionné", delisted: "Radié" },
  liquidity: { low: "Faible", medium: "Moyenne", high: "Élevée" },
  publishedStatus: { draft: "Brouillon", review: "En relecture", published: "Publiée", archived: "Archivée" },
  replication: { physical: "Physique", synthetic: "Synthétique" },
  distribution: { accumulating: "Capitalisation", distributing: "Distribution" },
  dataStatus: { verified: "Vérifié", estimated: "Estimé", pending: "En attente" },
  tier: { free: "Gratuit", investor: "Investor", pro: "Pro" },
  level: { beginner: "Débutant", intermediate: "Intermédiaire", advanced: "Avancé" },
  onboardingPath: { full: "Parcours complet", express: "Quiz express", direct: "Accès direct" },
  subscriptionStatus: {
    none: "Aucun abonnement",
    active: "Actif",
    trialing: "Période d'essai",
    past_due: "Paiement en retard",
    canceled: "Résilié",
    unpaid: "Impayé",
    incomplete: "Incomplet",
    incomplete_expired: "Expiré",
    paused: "En pause",
  },
} as const;
