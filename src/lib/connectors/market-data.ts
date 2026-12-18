import "server-only";
import { optionalServerEnv } from "@/lib/env.server";

/**
 * Connecteurs de données de marché — ABSTRAITS, côté serveur uniquement.
 * Appelés exclusivement par les tâches planifiées (cron), jamais par un clic
 * utilisateur ni depuis le navigateur. Les résultats sont écrits en base / cache,
 * puis servis à tous les membres depuis ce cache.
 */

export type MarketFeed = "eu_etf" | "equities" | "brvm";
export type DataStatus = "verified" | "estimated" | "pending";

export interface Quote {
  /** Identifiant interne de l'actif (assets.id) */
  assetId: string;
  /** null = donnée non publiée : l'UI affiche « En attente de publication » */
  value: number | null;
  currency: "EUR" | "USD" | "XOF";
  asOf: string | null;
  status: DataStatus;
  sourceUrl: string | null;
}

export interface MarketDataProvider {
  readonly feed: MarketFeed;
  readonly name: string;
  isConfigured(): boolean;
  fetchQuotes(assets: ReadonlyArray<{ id: string; isin: string | null; ticker: string | null }>): Promise<Quote[]>;
}

/** Adaptateur par défaut : ne renvoie AUCUN chiffre inventé. */
class NotConfiguredProvider implements MarketDataProvider {
  readonly name = "none";
  constructor(readonly feed: MarketFeed, private readonly currency: Quote["currency"]) {}
  isConfigured() {
    return false;
  }
  async fetchQuotes(assets: ReadonlyArray<{ id: string }>): Promise<Quote[]> {
    return assets.map((a) => ({
      assetId: a.id,
      value: null,
      currency: this.currency,
      asOf: null,
      status: "pending" as const,
      sourceUrl: null,
    }));
  }
}

const FEED_CONFIG: Record<MarketFeed, { providerVar: Parameters<typeof optionalServerEnv>[0]; currency: Quote["currency"] }> = {
  eu_etf: { providerVar: "MARKET_EU_ETF_PROVIDER", currency: "EUR" },
  equities: { providerVar: "MARKET_EQUITIES_PROVIDER", currency: "USD" },
  brvm: { providerVar: "MARKET_BRVM_PROVIDER", currency: "XOF" },
};

export function getMarketProvider(feed: MarketFeed): MarketDataProvider {
  const name = optionalServerEnv(FEED_CONFIG[feed].providerVar) ?? "none";
  switch (name) {
    // Brancher ici les vrais adaptateurs (ex. case "eodhd": return new EodhdProvider(...))
    default:
      return new NotConfiguredProvider(feed, FEED_CONFIG[feed].currency);
  }
}
