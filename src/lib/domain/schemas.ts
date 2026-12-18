import { z } from "zod";
import {
  ACCOUNT_WRAPPERS,
  ALERT_MODES,
  CURRENCIES,
  HORIZONS,
  REPORT_REASONS,
  REPORT_STATUSES,
  REPORT_TARGET_TYPES,
  USER_LEVELS,
  COURSE_CODES,
} from "./enums.ts";
import { isValidTimeZone, normalizePeriodMonth } from "./dates.ts";

/** Champ texte optionnel : "" -> null, trim, longueur max. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères maximum`)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

/**
 * Saisie d'un montant dans les 3 langues : « 1 250,50 » (fr), « 1,250.50 » (en),
 * « 1.250,50 » (es). Règle : espaces retirés ; si virgule ET point sont présents,
 * le DERNIER séparateur est décimal et l'autre est un séparateur de milliers ; un
 * séparateur unique répété est un séparateur de milliers ; présent une seule fois,
 * il est décimal. Un cas ambigu (« 1.250 ») produit 3 décimales => refusé par la
 * validation (jamais une mauvaise lecture silencieuse).
 */
export function normalizeAmountInput(raw: string): string {
  const v = raw.trim().replace(/[\s\u00A0\u202F']/g, "");
  const lastComma = v.lastIndexOf(",");
  const lastDot = v.lastIndexOf(".");
  if (lastComma >= 0 && lastDot >= 0) {
    const decimal = lastComma > lastDot ? "," : ".";
    const thousands = decimal === "," ? "." : ",";
    return v.split(thousands).join("").replace(decimal, ".");
  }
  for (const sep of [",", "."]) {
    const count = v.split(sep).length - 1;
    if (count > 1) return v.split(sep).join("");
    if (count === 1) return v.replace(sep, ".");
  }
  return v;
}

/** Montant > 0, 2 décimales max, saisi selon les usages fr / en / es. */
const amount = z
  .string()
  .trim()
  .transform(normalizeAmountInput)
  .refine((v) => /^\d{1,12}(\.\d{1,2})?$/.test(v), "Montant invalide (2 décimales max)")
  .transform(Number)
  .refine((n) => n > 0, "Le montant doit être strictement positif");

const uuid = z.uuid("Identifiant invalide");

/**
 * LISTE BLANCHE des champs modifiables d'une ligne de journal.
 * user_id, created_at, etc. ne sont JAMAIS lus depuis le formulaire.
 */
export const journalEntrySchema = z
  .object({
    asset_id: uuid,
    account_wrapper: z.enum(ACCOUNT_WRAPPERS),
    horizon: z.enum(HORIZONS),
    monthly_amount: amount,
    monthly_currency: z.enum(CURRENCIES),
    investment_day_of_month: z.coerce
      .number()
      .int("Jour entier attendu")
      .min(1, "Jour entre 1 et 28")
      .max(28, "Jour entre 1 et 28 (identique tous les mois, février compris)"),
    personal_thesis: optionalText(2000),
    personal_review_trigger: optionalText(1000),
    alert_mode: z.enum(ALERT_MODES).default("monthly_digest"),
    is_active: z
      .union([z.literal("on"), z.literal("true"), z.literal("false"), z.literal("")])
      .optional()
      .transform((v) => v === "on" || v === "true"),
  })
  .refine((v) => v.account_wrapper !== "pea" || v.monthly_currency === "EUR", {
    path: ["monthly_currency"],
    message: "Un PEA est un compte en euros (EUR)",
  });

export type JournalEntryInput = z.infer<typeof journalEntrySchema>;

export const journalReviewSchema = z
  .object({
    journal_entry_id: uuid,
    period_month: z
      .string()
      .transform((v, ctx) => {
        const p = normalizePeriodMonth(v);
        if (!p) {
          ctx.addIssue({ code: "custom", message: "Mois invalide (AAAA-MM)" });
          return z.NEVER;
        }
        return p;
      }),
    note: z.string().trim().min(1, "La note est obligatoire").max(4000, "4000 caractères maximum"),
    decision_summary: optionalText(500),
    allocated_amount_note: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? normalizeAmountInput(v) : ""))
      .refine((v) => v === "" || /^\d{1,12}(\.\d{1,2})?$/.test(v), "Montant invalide")
      .transform((v) => (v === "" ? null : Number(v))),
    allocated_currency: z
      .union([z.enum(CURRENCIES), z.literal("")])
      .optional()
      .transform((v) => (v ? v : null)),
  })
  .refine((v) => (v.allocated_amount_note === null) === (v.allocated_currency === null), {
    path: ["allocated_currency"],
    message: "Indiquez le montant ET la devise, ou aucun des deux",
  });

export type JournalReviewInput = z.infer<typeof journalReviewSchema>;

export const anomalyReportSchema = z
  .object({
    target_type: z.enum(REPORT_TARGET_TYPES),
    target_id: z.string().trim().min(1).max(64),
    reason: z.enum(REPORT_REASONS),
    description: optionalText(2000),
  })
  .superRefine((v, ctx) => {
    if (v.target_type === "asset" && !z.uuid().safeParse(v.target_id).success) {
      ctx.addIssue({ code: "custom", path: ["target_id"], message: "Fiche inconnue" });
    }
    if (v.target_type === "course" && !(COURSE_CODES as readonly string[]).includes(v.target_id)) {
      ctx.addIssue({ code: "custom", path: ["target_id"], message: "Cours inconnu" });
    }
    if (v.reason === "other" && (v.description?.length ?? 0) < 10) {
      ctx.addIssue({ code: "custom", path: ["description"], message: "Précisez le problème (10 caractères min.)" });
    }
  });

export const profileSettingsSchema = z.object({
  display_name: optionalText(80),
  self_declared_level: z
    .union([z.enum(USER_LEVELS), z.literal("")])
    .optional()
    .transform((v) => (v ? v : null)),
  preferred_currency: z.enum(CURRENCIES),
  timezone: z.string().trim().min(1).max(64).refine(isValidTimeZone, "Fuseau horaire inconnu"),
});

export const reportStatusUpdateSchema = z.object({
  report_id: uuid,
  status: z.enum(REPORT_STATUSES),
  note: optionalText(500),
});

/** Erreurs de champ lisibles, au format { champ: [messages] } */
export function fieldErrors(error: z.ZodError): Record<string, string[]> {
  return z.flattenError(error).fieldErrors as Record<string, string[]>;
}
