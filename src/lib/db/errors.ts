import "server-only";
import { captureError } from "@/lib/connectors/monitoring";

interface DbErrorLike {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
}

const KNOWN: Array<[RegExp, string]> = [
  [/AUREVIA_PEA_INELIGIBLE/, "Cet actif n'est pas éligible au PEA. Choisissez une autre enveloppe."],
  [/AUREVIA_ASSET_UNAVAILABLE|AUREVIA_ASSET_NOT_FOUND/, "Cet actif n'est pas disponible dans le catalogue publié."],
  [/AUREVIA_JOURNAL_LIMIT/, "Limite de 200 lignes de journal atteinte. Supprimez des lignes archivées."],
  [/AUREVIA_REPORT_RATE_LIMIT/, "Trop de signalements récents. Réessayez dans une heure."],
  [/AUREVIA_REPORT_TARGET_NOT_FOUND/, "Cette fiche n'existe pas ou n'est pas publiée."],
  [/AUREVIA_PROTECTED_FIELD|AUREVIA_FORBIDDEN|AUREVIA_SELF_ROLE_CHANGE/, "Action non autorisée."],
  [/AUREVIA_INVALID_TRANSITION/, "Ce changement de statut n'est pas autorisé depuis l'état actuel."],
  [/AUREVIA_NOT_FOUND/, "Élément introuvable."],
  [/assets_pea_market_chk/, "L'éligibilité PEA est réservée au marché européen."],
  [/assets_brvm_currency_chk/, "Une valeur BRVM est cotée en XOF."],
  [/assets_etf_pea_chk/, "Un ETF du catalogue est coté sur le marché européen."],
  [/assets_isin_key/, "Cet ISIN est déjà utilisé par une autre fiche."],
  [/assets_isin_check/, "Format d'ISIN invalide."],
  [/assets_ticker_market_uidx/, "Ce ticker existe déjà sur ce marché."],
  [/asset_details_price_date_chk/, "Le cours et sa date doivent être renseignés ensemble."],
  [/asset_details_net_le_gross_chk/, "Le rendement net estimé ne peut pas dépasser le rendement brut."],
  [/reviews_one_per_month_uniq/, "Une révision existe déjà pour cette ligne et ce mois."],
  [/reports_open_dedup_uidx/, "Vous avez déjà un signalement ouvert sur cet élément. Il est en cours de traitement."],
  [/journal_pea_eur_chk/, "Un PEA est un compte en euros : la devise doit être EUR."],
  [/investment_day_of_month/, "Le jour d'investissement doit être compris entre 1 et 28."],
];

/**
 * Traduit une erreur PostgREST/Postgres en message utilisateur.
 * Ne renvoie JAMAIS le message brut (noms de tables, contraintes, SQL).
 */
export function userMessageForDbError(error: DbErrorLike, context: string): string {
  const haystack = `${error.message ?? ""} ${error.details ?? ""} ${error.hint ?? ""}`;
  for (const [pattern, message] of KNOWN) {
    if (pattern.test(haystack)) return message;
  }
  if (error.code === "42501") return "Action non autorisée.";
  if (error.code === "23505") return "Cet élément existe déjà.";
  if (error.code === "23514" || error.code === "22P02") return "Certaines valeurs sont invalides.";
  captureError(new Error(error.message ?? "Erreur base de données"), { context, code: error.code });
  return "Une erreur technique est survenue. Réessayez dans un instant.";
}
