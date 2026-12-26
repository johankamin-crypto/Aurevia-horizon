import { dedupeHoldings } from "./holding-identity.ts";
import { DATA_STATUSES, type DataStatus } from "../domain/enums.ts";

/**
 * Contenu structuré des fiches (colonnes JSONB de asset_details).
 * - read*()  : lecture TOLÉRANTE pour l'affichage (élément invalide = ignoré, jamais de crash).
 * - parse*Lines() : saisie admin « une ligne = un élément », champs séparés par « | ».
 */

export interface RiskItem {
  title: string;
  detail: string | null;
}
export interface MetricItem {
  label: string;
  value: string | null;
  unit: string | null;
  status: DataStatus;
  as_of: string | null;
}
export interface HoldingItem {
  name: string;
  weight_pct: number | null;
  /** Facultatif : permet un rapprochement exact entre ETF (sinon rapprochement par nom normalisé) */
  isin?: string | null;
}
export interface OverlapItem {
  benchmark: string;
  overlap_pct: number | null;
  as_of: string | null;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ISIN_RE = /^[A-Z]{2}[A-Z0-9]{9}[0-9]$/;
const str = (v: unknown, max = 300): string | null =>
  typeof v === "string" && v.trim() !== "" ? v.trim().slice(0, max) : typeof v === "number" && Number.isFinite(v) ? String(v) : null;
const pct = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v.replace(",", ".")) : NaN;
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
};
const date = (v: unknown): string | null => (typeof v === "string" && DATE_RE.test(v) ? v : null);
const status = (v: unknown): DataStatus => ((DATA_STATUSES as readonly unknown[]).includes(v) ? (v as DataStatus) : "pending");

// ---------------------------------------------------------------- lecture
export function readRisks(json: unknown): RiskItem[] {
  if (!Array.isArray(json)) return [];
  return json.flatMap((r): RiskItem[] => {
    if (typeof r === "string") return r.trim() ? [{ title: r.trim().slice(0, 200), detail: null }] : [];
    if (r && typeof r === "object") {
      const title = str((r as Record<string, unknown>).title, 200);
      return title ? [{ title, detail: str((r as Record<string, unknown>).detail, 1000) }] : [];
    }
    return [];
  });
}

export function readMetrics(json: unknown): MetricItem[] {
  const items = json && typeof json === "object" && !Array.isArray(json) ? (json as Record<string, unknown>).items : null;
  if (!Array.isArray(items)) return [];
  return items.flatMap((m): MetricItem[] => {
    if (!m || typeof m !== "object") return [];
    const o = m as Record<string, unknown>;
    const label = str(o.label, 120);
    if (!label) return [];
    return [{ label, value: str(o.value, 60), unit: str(o.unit, 20), status: status(o.status), as_of: date(o.as_of) }];
  });
}

export function readHoldings(json: unknown): HoldingItem[] {
  if (!Array.isArray(json)) return [];
  return json.flatMap((h): HoldingItem[] => {
    if (!h || typeof h !== "object") return [];
    const o = h as Record<string, unknown>;
    const name = str(o.name, 120);
    const isin = typeof o.isin === "string" && ISIN_RE.test(o.isin) ? o.isin : null;
    return name ? [{ name, weight_pct: pct(o.weight_pct), ...(isin ? { isin } : {}) }] : [];
  });
}

export function readOverlaps(json: unknown): OverlapItem[] {
  if (!Array.isArray(json)) return [];
  return json.flatMap((o): OverlapItem[] => {
    if (!o || typeof o !== "object") return [];
    const r = o as Record<string, unknown>;
    const benchmark = str(r.benchmark, 120);
    return benchmark ? [{ benchmark, overlap_pct: pct(r.overlap_pct), as_of: date(r.as_of) }] : [];
  });
}

// ---------------------------------------------------------------- saisie admin
export interface LinesResult<T> {
  items: T[];
  errors: string[];
}

function splitLines(text: string | null | undefined, maxLines: number): string[][] {
  return (text ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== "")
    .slice(0, maxLines)
    .map((l) => l.split("|").map((p) => p.trim()));
}

const parseNumber = (raw: string | undefined): number | null => {
  if (!raw) return null;
  const n = Number(raw.replace(/[\s\u00A0\u202F%]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
};

export function parseRiskLines(text: string | null | undefined): LinesResult<RiskItem> {
  const items: RiskItem[] = [];
  const errors: string[] = [];
  splitLines(text, 30).forEach(([title, ...rest], i) => {
    if (!title) errors.push(`Risque ligne ${i + 1} : titre manquant`);
    else if (title.length > 200) errors.push(`Risque ligne ${i + 1} : titre trop long (200 max)`);
    else items.push({ title, detail: rest.join(" | ").slice(0, 1000) || null });
  });
  return { items, errors };
}

export function parseMetricLines(text: string | null | undefined): LinesResult<MetricItem> {
  const items: MetricItem[] = [];
  const errors: string[] = [];
  splitLines(text, 30).forEach(([label, value, unit, st, asOf], i) => {
    const n = i + 1;
    if (!label) return void errors.push(`Métrique ligne ${n} : libellé manquant`);
    const s = (st || "pending").toLowerCase();
    if (!(DATA_STATUSES as readonly string[]).includes(s)) return void errors.push(`Métrique ligne ${n} : statut verified/estimated/pending attendu`);
    if (asOf && !DATE_RE.test(asOf)) return void errors.push(`Métrique ligne ${n} : date AAAA-MM-JJ attendue`);
    items.push({
      label: label.slice(0, 120),
      value: value ? value.slice(0, 60) : null,
      unit: unit ? unit.slice(0, 20) : null,
      status: s as DataStatus,
      as_of: asOf || null,
    });
  });
  return { items, errors };
}

export function parseHoldingLines(text: string | null | undefined): LinesResult<HoldingItem> {
  const items: HoldingItem[] = [];
  const errors: string[] = [];
  splitLines(text, 200).forEach(([name, weight, isin], i) => {
    const n = i + 1;
    if (!name) return void errors.push(`Position ligne ${n} : nom manquant`);
    const w = parseNumber(weight);
    if (w !== null && (Number.isNaN(w) || w < 0 || w > 100)) return void errors.push(`Position ligne ${n} : poids entre 0 et 100 attendu`);
    const code = isin?.toUpperCase();
    if (code && !ISIN_RE.test(code)) return void errors.push(`Position ligne ${n} : ISIN au format invalide`);
    items.push({ name: name.slice(0, 120), weight_pct: w, ...(code ? { isin: code } : {}) });
  });
  const deduped = dedupeHoldings(items);
  if (deduped.duplicateCount) errors.push("Positions dupliquées : données à vérifier.");
  const total = deduped.items.reduce((sum, h) => sum + (h.weight_pct ?? 0), 0);
  if (total > 100.5) errors.push(`Somme des poids supérieure à 100 % (${Math.round(total * 10) / 10} %)`);
  return { items, errors };
}

export function parseOverlapLines(text: string | null | undefined): LinesResult<OverlapItem> {
  const items: OverlapItem[] = [];
  const errors: string[] = [];
  splitLines(text, 15).forEach(([benchmark, overlap, asOf], i) => {
    const n = i + 1;
    if (!benchmark) return void errors.push(`Overlap ligne ${n} : indice de référence manquant`);
    const o = parseNumber(overlap);
    if (o !== null && (Number.isNaN(o) || o < 0 || o > 100)) return void errors.push(`Overlap ligne ${n} : pourcentage entre 0 et 100 attendu`);
    if (!asOf || !DATE_RE.test(asOf)) return void errors.push(`Overlap ligne ${n} : date AAAA-MM-JJ obligatoire (repère daté)`);
    items.push({ benchmark: benchmark.slice(0, 120), overlap_pct: o, as_of: asOf });
  });
  return { items, errors };
}

// ---------------------------------------------------------------- pré-remplissage du formulaire
export const risksToLines = (r: RiskItem[]) => r.map((x) => [x.title, x.detail].filter(Boolean).join(" | ")).join("\n");
export const metricsToLines = (m: MetricItem[]) =>
  m.map((x) => [x.label, x.value ?? "", x.unit ?? "", x.status, x.as_of ?? ""].join(" | ").replace(/( \| )+$/, "")).join("\n");
export const holdingsToLines = (h: HoldingItem[]) =>
  h.map((x) => [x.name, x.weight_pct ?? "", x.isin ?? ""].join(" | ").replace(/( \| )+$/, "")).join("\n");
export const overlapsToLines = (o: OverlapItem[]) =>
  o.map((x) => [x.benchmark, x.overlap_pct ?? "", x.as_of ?? ""].join(" | ")).join("\n");
