import type { GlossaryId } from "./glossary.data.ts";

/** Verrouillage des cours inchangé : uniquement des identifiants de notions publiques. */
export const INTENSIVE_GLOSSARY = {
  1: ["budget", "patrimoine"],
  2: ["budget", "epargne_precaution"],
  3: ["epargne_precaution", "inflation"],
  4: ["inflation", "performance"],
  5: ["taeg", "interets_composes"],
  6: ["interets_composes", "taeg"],
  7: ["budget", "taeg"],
  8: ["taeg", "budget"],
  9: ["epargne_precaution", "inflation"],
  10: ["assurance_vie", "perte_capital"],
  11: ["horizon", "volatilite", "perte_capital", "liquidite"],
  12: ["diversification", "allocation", "overlap"],
  13: ["action", "dividende", "per", "cours", "performance"],
  14: ["obligation", "liquidite", "perte_capital"],
  15: ["etf", "indice", "replication_physique", "replication_synthetique", "overlap"],
  16: ["ter", "performance"],
  17: ["cto", "pea", "assurance_vie", "per_retraite"],
  18: ["irvm", "dividende", "pea"],
  19: ["xof", "performance"],
  20: ["scpi", "psfp", "liquidite"],
  21: ["volatilite", "horizon"],
  22: ["perte_capital", "psfp"],
  23: ["cours", "performance", "per", "ter"],
  24: ["budget", "horizon", "allocation", "diversification"],
} as const satisfies Record<number, readonly GlossaryId[]>;

export function intensiveGlossaryIds(n: number): readonly GlossaryId[] {
  return INTENSIVE_GLOSSARY[n as keyof typeof INTENSIVE_GLOSSARY] ?? [];
}
