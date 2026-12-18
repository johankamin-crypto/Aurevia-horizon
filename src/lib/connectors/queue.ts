import "server-only";

/**
 * File d'attente / traitement par lots — interface prête pour la Brique 4
 * (Upstash QStash, Inngest ou Trigger.dev). Rien n'est envoyé en Brique 1.
 *
 * Contrat attendu par le moteur d'alertes :
 *  - lots de 500 destinataires max, cadencés ;
 *  - chaque envoi réserve d'abord sa ligne alerts_log (UNIQUE dedup_key,user_id,channel)
 *    => un job rejoué ne renvoie jamais deux fois la même alerte.
 */

export type JobName = "alerts.dispatch_batch" | "digest.monthly_window" | "market.sync_feed";

export interface QueueAdapter {
  enqueue(job: JobName, payload: Record<string, unknown>, opts?: { delaySeconds?: number; dedupId?: string }): Promise<void>;
}

export class QueueNotConfiguredError extends Error {
  constructor() {
    super("File d'attente non configurée (prévue en Brique 4)");
    this.name = "QueueNotConfiguredError";
  }
}

export const queue: QueueAdapter = {
  async enqueue() {
    throw new QueueNotConfiguredError();
  },
};

export function chunk<T>(items: readonly T[], size: number): T[][] {
  if (size < 1) throw new Error("Taille de lot invalide");
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
