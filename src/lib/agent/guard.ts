/**
 * Filet de sécurité sur les réponses de l'agent (module PUR, testé).
 * Les consignes interdisent déjà tout conseil ; si une réponse contient malgré tout
 * une expression prescriptive (fr / en / es), elle est remplacée par un message
 * neutre et marquée « flagged » en base.
 */
import { findPortfolioAdviceTerms, findPrescriptiveTerms } from "../domain/compliance.ts";

export interface ReviewedReply {
  text: string;
  flagged: boolean;
  terms: string[];
}

export function reviewAgentReply(raw: string, fallback: string): ReviewedReply {
  const text = (raw ?? "").trim();
  if (!text) return { text: fallback, flagged: true, terms: ["empty"] };
  // Langage prescriptif général + appréciations ou consignes sur la répartition du membre
  const terms = [...findPrescriptiveTerms(text), ...findPortfolioAdviceTerms(text)];
  if (terms.length > 0) return { text: fallback, flagged: true, terms };
  return { text, flagged: false, terms: [] };
}
