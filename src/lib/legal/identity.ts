/**
 * Identité légale de l'éditeur — SOURCE UNIQUE pour les mentions légales, les CGV
 * et la politique de confidentialité (fr, en, es).
 * Données publiques du registre (INSEE / RNE). Aucun secret ici.
 */
export const PUBLISHER = {
  name: "Kamin Mema Johan Habib",
  status: { fr: "Entrepreneur individuel (EI)", en: "Sole trader (French “entrepreneur individuel”, EI)", es: "Empresario individual (EI, derecho francés)" },
  siren: "908 351 018",
  siret: "908 351 018 00027",
  register: "Registre national des entreprises (RNE)",
  registeredOn: "2026-03-26",
  apeCode: "8211Z",
  address: "6 rue Jean Rostand, 91300 Massy, France",
  email: "mema.kamin1@gmail.com",
  /** Numéro calculé à partir du SIREN : à confirmer sur impots.gouv.fr (espace professionnel). */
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
  vercel: { name: "Vercel Inc.", address: "440 N Barranca Ave #4133, Covina, CA 91723, USA", website: "https://vercel.com" },
  supabase: { name: "Supabase Pte. Ltd.", address: "65 Chulia Street #38-02/03, OCBC Centre, Singapore 049513", website: "https://supabase.com" },
  stripe: { name: "Stripe Payments Europe, Limited", address: "One Wilton Park, Wilton Place, Dublin 2, D02 FX04, Irlande / Ireland / Irlanda", website: "https://stripe.com" },
  resend: { name: "Plus Five Five, Inc. (Resend)", address: "2261 Market Street #5039, San Francisco, CA 94114, USA", website: "https://resend.com" },
  upstash: { name: "Upstash, Inc.", address: "USA", website: "https://upstash.com" },
} as const;

/** Date de dernière mise à jour des trois documents (AAAA-MM-JJ). */
export const LEGAL_UPDATED_AT = "2026-12-22";

/** Durée de conservation des journaux techniques (doit rester égale à RETENTION_DAYS du job cleanup). */
export const TECH_LOG_RETENTION_DAYS = 400;
