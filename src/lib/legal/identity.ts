/**
 * Identité légale de l'éditeur — SOURCE UNIQUE pour les mentions légales, les CGV
 * et la politique de confidentialité (fr, en, es).
 * Données publiques du registre (INSEE / RNE). Aucun secret ici.
 */
export const PUBLISHER = {
  name: "Kamin Mema Johan Habib",
  /** Nom suivi immédiatement de « EI » (art. R526-27 du Code de commerce) : à utiliser dans tous les documents. */
  legalName: "Kamin Mema Johan Habib EI",
  status: { fr: "entrepreneur individuel", en: "sole trader (French “entrepreneur individuel”)", es: "empresario individual (derecho francés)" },
  siren: "908 351 018",
  siret: "908 351 018 00027",
  register: "Registre national des entreprises (RNE)",
  registeredOn: "2026-03-26",
  apeCode: "8211Z",
  address: "6 rue Jean Rostand, 91300 Massy, France",
  email: "mema.kamin1@gmail.com",
  /**
   * Téléphone : obligatoire pour une personne physique (LCEN art. 6, III, 1, a ;
   * Code de la consommation art. L221-5 et R111-1). null = à compléter par l'éditeur.
   */
  phone: "06 66 31 69 23 (+33 6 66 31 69 23)" as string | null,
  /**
   * Confirmé par l'éditeur le 24/12/2026. Attention : le service européen VIES le déclarait
   * « non valide » le même jour (contrôle public, 24/12/2026 15 h 57) — à vérifier auprès du SIE.
   */
  vatNumber: "FR56908351018",
  vatRate: "20 %",
  publicationDirector: "Kamin Mema Johan Habib",
} as const;

/**
 * Médiateur de la consommation (art. L612-1 du Code de la consommation).
 * null = adhésion en cours : la page affiche « à compléter ». À renseigner
 * AVANT toute vente au public.
 */
export const MEDIATOR: { name: string; website: string; address: string } | null = null;

export const HOSTS = {
  vercel: { name: "Vercel Inc.", address: "440 N Barranca Ave #4133, Covina, CA 91723, USA", website: "https://vercel.com", contact: "+1 559 288 7060" },
  supabase: { name: "Supabase Pte. Ltd.", address: "65 Chulia Street #38-02/03, OCBC Centre, Singapore 049513", website: "https://supabase.com", contact: "legal@supabase.io" },
  stripe: { name: "Stripe Payments Europe, Limited", address: "One Wilton Park, Wilton Place, Dublin 2, D02 FX04, Irlande / Ireland / Irlanda", website: "https://stripe.com" },
  resend: { name: "Plus Five Five, Inc. (Resend)", address: "2261 Market Street #5039, San Francisco, CA 94114, USA", website: "https://resend.com" },
  upstash: { name: "Upstash, Inc.", address: "San Jose, CA, USA", website: "https://upstash.com", contact: "support@upstash.com" },
  /** Guide IA (uniquement lorsque AI_FEATURES_ENABLED=true) : passerelle Vercel AI Gateway puis modèle Claude. */
  anthropic: { name: "Anthropic, PBC", address: "548 Market Street, PMB 90375, San Francisco, CA 94104, USA", website: "https://www.anthropic.com" },
} as const;

/** Date de dernière mise à jour des trois documents (AAAA-MM-JJ). */
export { LEGAL_UPDATED_AT } from "./version.ts";

/** Durée de conservation des journaux techniques (doit rester égale à RETENTION_DAYS du job cleanup). */
export const TECH_LOG_RETENTION_DAYS = 400;
