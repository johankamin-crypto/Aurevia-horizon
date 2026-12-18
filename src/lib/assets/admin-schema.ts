import { z } from "zod";
import {
  ASSET_CLASSES,
  CURRENCIES,
  DATA_STATUSES,
  DISTRIBUTION_POLICIES,
  HORIZONS,
  LIFECYCLE_STATUSES,
  LIQUIDITY_TIERS,
  MARKETS,
  REPLICATION_TYPES,
} from "../domain/enums.ts";
import { findPrescriptiveTerms } from "../domain/compliance.ts";
import { parseHoldingLines, parseMetricLines, parseOverlapLines, parseRiskLines } from "./content.ts";
import { isValidIsin } from "./publication.ts";

/**
 * Formulaire admin d'une fiche -> charge utile de admin_save_asset().
 * Liste blanche stricte : seules les clés ci-dessous atteignent la base.
 */

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères maximum`)
    .optional()
    .transform((v) => (v ? v : null));

const optionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .union([z.enum(values), z.literal("")])
    .optional()
    .transform((v) => (v ? v : null));

const isoDate = z
  .string()
  .trim()
  .optional()
  .refine((v) => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), "Date AAAA-MM-JJ attendue")
  .transform((v) => (v ? v : null));

const decimal = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v.replace(/[\s\u00A0\u202F%]/g, "").replace(",", ".") : ""))
    .refine((v) => v === "" || (/^\d+(\.\d+)?$/.test(v) && Number(v) >= min && Number(v) <= max), `${label} : nombre entre ${min} et ${max}`)
    .transform((v) => (v === "" ? null : Number(v)));

const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true");

export const assetFormSchema = z
  .object({
    name: z.string().trim().min(1, "Nom obligatoire").max(200),
    isin: z
      .string()
      .trim()
      .toUpperCase()
      .optional()
      .refine((v) => !v || isValidIsin(v), "ISIN invalide (format ou clé de contrôle)")
      .transform((v) => (v ? v : null)),
    ticker: z
      .string()
      .trim()
      .toUpperCase()
      .max(20)
      .optional()
      .refine((v) => !v || /^[A-Z0-9.\-]+$/.test(v), "Ticker : lettres, chiffres, point, tiret")
      .transform((v) => (v ? v : null)),
    asset_class: z.enum(ASSET_CLASSES),
    market: z.enum(MARKETS),
    currency: z.enum(CURRENCIES),
    pea_eligible: checkbox,
    is_demo: checkbox,
    lifecycle_status: z.enum(LIFECYCLE_STATUSES),
    liquidity_tier: optionalEnum(LIQUIDITY_TIERS),
    source_url: z
      .string()
      .trim()
      .max(500)
      .optional()
      .refine((v) => {
        if (!v) return true;
        try {
          const u = new URL(v);
          return u.protocol === "https:" && u.hostname.includes(".");
        } catch {
          return false;
        }
      }, "URL https complète attendue")
      .transform((v) => (v ? v : null)),
    data_as_of: isoDate,
    analysis_horizons: z.array(z.enum(HORIZONS)).max(3).default([]),

    ter_pct: decimal(0, 10, "TER"),
    replication_type: optionalEnum(REPLICATION_TYPES),
    distribution_policy: optionalEnum(DISTRIBUTION_POLICIES),
    dividend_yield_gross_pct: decimal(0, 100, "Rendement brut"),
    dividend_yield_net_est_pct: decimal(0, 100, "Rendement net estimé"),
    withholding_tax_note: text(1000),
    thesis_summary: text(4000),
    invalidation_rule: text(1000),
    invalidation_status: z.enum(DATA_STATUSES).default("pending"),
    last_price: decimal(0.0001, 1e12, "Cours"),
    last_price_as_of: isoDate,
    top_holdings_as_of: isoDate,
    risks_lines: z.string().max(20_000).optional(),
    metrics_lines: z.string().max(20_000).optional(),
    holdings_lines: z.string().max(40_000).optional(),
    overlap_lines: z.string().max(5_000).optional(),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });

    if (v.asset_class === "etf_pea" && v.market !== "EU") issue("market", "Un ETF du catalogue est coté en Europe");
    if (v.asset_class === "brvm" && v.market !== "BRVM") issue("market", "Une action BRVM est cotée sur la BRVM");
    if (v.market === "BRVM" && v.currency !== "XOF") issue("currency", "La BRVM cote en XOF");
    if (v.pea_eligible && v.market !== "EU") issue("pea_eligible", "PEA réservé au marché européen");
    if (v.dividend_yield_gross_pct !== null && v.dividend_yield_net_est_pct !== null && v.dividend_yield_net_est_pct > v.dividend_yield_gross_pct) {
      issue("dividend_yield_net_est_pct", "Le net estimé ne peut dépasser le brut");
    }
    if ((v.last_price === null) !== (v.last_price_as_of === null)) issue("last_price_as_of", "Cours et date vont ensemble");
    const today = new Date().toISOString().slice(0, 10);
    for (const k of ["data_as_of", "last_price_as_of", "top_holdings_as_of"] as const) {
      if (v[k] && v[k]! > today) issue(k, "Date dans le futur");
    }

    for (const [field, parsed] of [
      ["risks_lines", parseRiskLines(v.risks_lines)],
      ["metrics_lines", parseMetricLines(v.metrics_lines)],
      ["holdings_lines", parseHoldingLines(v.holdings_lines)],
      ["overlap_lines", parseOverlapLines(v.overlap_lines)],
    ] as const) {
      if (parsed.errors.length) issue(field, parsed.errors.slice(0, 3).join(" · "));
    }

    for (const field of ["name", "thesis_summary", "invalidation_rule", "withholding_tax_note", "risks_lines", "metrics_lines"] as const) {
      const terms = findPrescriptiveTerms(v[field]);
      if (terms.length) issue(field, `Langage prescriptif interdit : « ${terms.join(" », « ")} »`);
    }
  });

export type AssetFormValues = z.infer<typeof assetFormSchema>;

/** Construit la charge utile exacte attendue par admin_save_asset(). */
export function toSavePayload(v: AssetFormValues): Record<string, unknown> {
  return {
    name: v.name,
    isin: v.isin,
    ticker: v.ticker,
    asset_class: v.asset_class,
    market: v.market,
    currency: v.currency,
    pea_eligible: v.pea_eligible,
    is_demo: v.is_demo,
    lifecycle_status: v.lifecycle_status,
    liquidity_tier: v.liquidity_tier,
    source_url: v.source_url,
    data_as_of: v.data_as_of,
    analysis_horizons: v.analysis_horizons,
    ter_pct: v.ter_pct,
    replication_type: v.replication_type,
    distribution_policy: v.distribution_policy,
    dividend_yield_gross_pct: v.dividend_yield_gross_pct,
    dividend_yield_net_est_pct: v.dividend_yield_net_est_pct,
    withholding_tax_note: v.withholding_tax_note,
    thesis_summary: v.thesis_summary,
    invalidation_rule: v.invalidation_rule,
    invalidation_status: v.invalidation_status,
    last_price: v.last_price,
    last_price_as_of: v.last_price_as_of,
    top_holdings_as_of: v.top_holdings_as_of,
    risks_json: parseRiskLines(v.risks_lines).items,
    key_metrics_json: { items: parseMetricLines(v.metrics_lines).items },
    top_holdings_json: parseHoldingLines(v.holdings_lines).items,
    overlap_benchmarks_json: parseOverlapLines(v.overlap_lines).items,
  };
}
