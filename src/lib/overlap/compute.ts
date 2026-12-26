/**
 * Vérificateur d'overlap (chevauchement de positions entre ETF) — calcul PUR.
 *
 * Méthode descriptive standard : recouvrement de deux fonds = Σ min(poids A, poids B)
 * sur les positions communes. 100 % = compositions identiques ; 0 % = aucune position commune.
 * Rapprochement des positions par ISIN quand il est fourni, sinon par nom normalisé.
 *
 * Aucune interprétation, aucun classement « meilleur / moins bon » : seulement des faits
 * calculés sur des données datées, avec leur statut de fiabilité.
 */
import type { HoldingItem } from "../assets/content.ts";
import { dedupeHoldings, normalizeHoldingKey } from "../assets/holding-identity.ts";
export { normalizeHoldingKey };

export type OverlapStatus = "available" | "partial" | "unavailable";

export interface EtfComposition {
  assetId: string;
  name: string;
  isDemo: boolean;
  holdings: HoldingItem[];
  asOf: string | null; // AAAA-MM-JJ
}

export interface EtfDiagnostics {
  assetId: string;
  name: string;
  isDemo: boolean;
  asOf: string | null;
  holdingsCount: number;
  /** Somme des poids publiés (null si aucun poids connu) */
  coveragePct: number | null;
  status: OverlapStatus;
  reasons: string[];
}

export interface CommonHolding {
  name: string;
  weights: Array<number | null>; // un poids par ETF de la paire (ou du groupe), dans l'ordre
  overlapPct: number | null; // min des poids, si tous connus
}

export interface PairResult {
  a: string;
  b: string;
  status: OverlapStatus;
  /** Recouvrement estimé (Σ min des poids) ; null si indisponible */
  overlapPct: number | null;
  /** true si le chiffre ne porte que sur une partie de la composition (minimum observé) */
  isLowerBound: boolean;
  commonCount: number;
  common: CommonHolding[];
  reasons: string[];
}

export interface OverlapResult {
  status: OverlapStatus;
  etfs: EtfDiagnostics[];
  pairs: PairResult[];
  /** Positions présentes dans TOUS les ETF (si au moins 3 ETF exploitables) */
  commonToAll: CommonHolding[] | null;
  asOfRange: { min: string | null; max: string | null };
}

export const OVERLAP_LIMITS = {
  minEtfs: 2,
  maxEtfs: 6,
  /** En dessous, seules les principales positions sont publiées : résultat partiel */
  fullCoverageMinPct: 90,
  /** Au-delà, la composition est jugée ancienne : « date à vérifier » */
  staleAfterDays: 120,
  /** Écart maximal entre les dates de deux compositions comparées */
  maxDateGapDays: 31,
} as const;

const DAY_MS = 86_400_000;
const round1 = (n: number) => Math.round(n * 10) / 10;

function daysBetween(a: string, b: string): number {
  return Math.abs(Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / DAY_MS;
}

/** No double counting: ambiguous repeated weights remain unknown. */
function indexHoldings(holdings: HoldingItem[]): Map<string, { name: string; weight: number | null }> {
  return new Map(dedupeHoldings(holdings).items.map((h) => [normalizeHoldingKey(h), { name: h.name, weight: h.weight_pct }]));
}

export function diagnose(etf: EtfComposition, now: Date): EtfDiagnostics {
  const reasons: string[] = [];
  const unique = dedupeHoldings(etf.holdings);
  const known = unique.items.filter((h) => h.weight_pct !== null);
  const coverage = known.length ? round1(known.reduce((s, h) => s + (h.weight_pct ?? 0), 0)) : null;
  let status: OverlapStatus = "available";

  if (!etf.holdings.length) {
    status = "unavailable";
    reasons.push("Composition non publiée");
  } else if (!etf.asOf) {
    status = "unavailable";
    reasons.push("Composition sans date de référence");
  } else {
    if (coverage === null || known.length < unique.items.length) {
      status = "partial";
      reasons.push("Poids manquants pour certaines positions");
    }
    if (unique.duplicateCount) {
      status = "partial";
      reasons.push("Positions dupliquées : données à vérifier.");
    }
    if (coverage !== null && coverage > 100.5) {
      status = "unavailable";
      reasons.push("Somme des poids incohérente : données à vérifier.");
    }
    if (coverage !== null && coverage < OVERLAP_LIMITS.fullCoverageMinPct) {
      status = "partial";
      reasons.push(`Seules les principales positions sont publiées (${String(coverage).replace(".", ",")} % du fonds)`);
    }
    const age = (now.getTime() - Date.parse(`${etf.asOf}T00:00:00Z`)) / DAY_MS;
    if (!Number.isFinite(age) || age < 0) {
      status = "unavailable";
      reasons.push("Date de composition invalide ou future.");
    }
    if (age > OVERLAP_LIMITS.staleAfterDays) {
      if (status !== "unavailable") status = "partial";
      reasons.push(`Composition datée de plus de ${OVERLAP_LIMITS.staleAfterDays} jours`);
    }
  }
  return {
    assetId: etf.assetId,
    name: etf.name,
    isDemo: etf.isDemo,
    asOf: etf.asOf,
    holdingsCount: unique.items.length,
    coveragePct: coverage,
    status,
    reasons,
  };
}

function worst(...statuses: OverlapStatus[]): OverlapStatus {
  if (statuses.includes("unavailable")) return "unavailable";
  if (statuses.includes("partial")) return "partial";
  return "available";
}

export function comparePair(a: EtfComposition, b: EtfComposition, da: EtfDiagnostics, db: EtfDiagnostics): PairResult {
  const reasons: string[] = [];
  let status = worst(da.status, db.status);
  if (status === "unavailable") {
    return { a: a.assetId, b: b.assetId, status, overlapPct: null, isLowerBound: false, commonCount: 0, common: [], reasons: ["Composition indisponible pour au moins un des deux ETF"] };
  }
  if (a.asOf && b.asOf && daysBetween(a.asOf, b.asOf) > OVERLAP_LIMITS.maxDateGapDays) {
    status = "partial";
    reasons.push(`Compositions de dates éloignées (${a.asOf} / ${b.asOf}) : date à vérifier`);
  }

  const ia = indexHoldings(a.holdings);
  const ib = indexHoldings(b.holdings);
  const common: CommonHolding[] = [];
  let sum = 0;
  let unknownWeight = false;
  for (const [key, ha] of ia) {
    const hb = ib.get(key);
    if (!hb) continue;
    const m = ha.weight !== null && hb.weight !== null ? Math.min(ha.weight, hb.weight) : null;
    if (m === null) unknownWeight = true;
    else sum += m;
    common.push({ name: ha.name, weights: [ha.weight, hb.weight], overlapPct: m === null ? null : round1(m) });
  }
  common.sort((x, y) => (y.overlapPct ?? -1) - (x.overlapPct ?? -1) || x.name.localeCompare(y.name, "fr"));
  if (unknownWeight) {
    status = "partial";
    reasons.push("Poids inconnus pour certaines positions communes");
  }
  const isLowerBound = da.status !== "available" || db.status !== "available" || unknownWeight;
  if (isLowerBound && !reasons.length) reasons.push("Recouvrement minimal observé sur les positions publiées");

  return {
    a: a.assetId,
    b: b.assetId,
    status,
    overlapPct: round1(Math.min(sum, 100)),
    isLowerBound,
    commonCount: common.length,
    common,
    reasons,
  };
}

export function computeOverlap(etfs: EtfComposition[], now: Date = new Date()): OverlapResult {
  if (etfs.length < OVERLAP_LIMITS.minEtfs || etfs.length > OVERLAP_LIMITS.maxEtfs) {
    throw new Error(`Comparaison possible de ${OVERLAP_LIMITS.minEtfs} à ${OVERLAP_LIMITS.maxEtfs} ETF`);
  }
  const diags = etfs.map((e) => diagnose(e, now));
  const pairs: PairResult[] = [];
  for (let i = 0; i < etfs.length; i += 1) {
    for (let j = i + 1; j < etfs.length; j += 1) {
      pairs.push(comparePair(etfs[i]!, etfs[j]!, diags[i]!, diags[j]!));
    }
  }

  // Positions communes à tous les ETF exploitables (3 ETF ou plus)
  let commonToAll: CommonHolding[] | null = null;
  const usable = etfs.filter((_, i) => diags[i]!.status !== "unavailable");
  if (etfs.length >= 3 && usable.length === etfs.length) {
    const indexes = usable.map((e) => indexHoldings(e.holdings));
    commonToAll = [];
    for (const [key, h] of indexes[0]!) {
      if (!indexes.every((ix) => ix.has(key))) continue;
      const weights = indexes.map((ix) => ix.get(key)!.weight);
      const known = weights.every((w): w is number => w !== null);
      commonToAll.push({ name: h.name, weights, overlapPct: known ? round1(Math.min(...weights)) : null });
    }
    commonToAll.sort((x, y) => (y.overlapPct ?? -1) - (x.overlapPct ?? -1) || x.name.localeCompare(y.name, "fr"));
  }

  const dates = etfs.map((e) => e.asOf).filter((d): d is string => Boolean(d)).sort();
  // Statut global : indisponible seulement si AUCUNE paire n'est calculable ; partiel dès qu'une paire l'est
  const overall: OverlapStatus = pairs.every((p) => p.status === "unavailable")
    ? "unavailable"
    : pairs.every((p) => p.status === "available")
      ? "available"
      : "partial";
  return {
    status: overall,
    etfs: diags,
    pairs,
    commonToAll,
    asOfRange: { min: dates[0] ?? null, max: dates.at(-1) ?? null },
  };
}

/** Sélection d'ETF depuis l'URL : UUID valides, dédoublonnés, TRIÉS (clé de cache déterministe). */
export function parseSelection(raw: string | string[] | undefined): { ids: string[]; tooMany: boolean } {
  const parts = (Array.isArray(raw) ? raw : raw ? [raw] : []).flatMap((v) => v.split(","));
  const ids = [...new Set(parts.map((v) => v.trim().toLowerCase()).filter((v) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v)))].sort();
  return { ids: ids.slice(0, OVERLAP_LIMITS.maxEtfs), tooMany: ids.length > OVERLAP_LIMITS.maxEtfs };
}
