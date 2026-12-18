import "server-only";
import { createHash } from "node:crypto";
import { optionalServerEnv } from "@/lib/env.server";
import { getRedis } from "./redis";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { captureError, captureWarning } from "./monitoring";

/**
 * Adaptateur d'e-mails transactionnels (Resend par défaut ; Brevo/Postmark prévus).
 * - Envoi uniquement côté serveur.
 * - Liste de suppression (rebonds durs, plaintes, désabonnements) consultée
 *   AVANT chaque envoi ; les adresses y sont stockées hachées (SHA-256).
 * - Clé d'idempotence obligatoire : un retry ne renvoie jamais deux fois le même e-mail.
 */

export type EmailCategory = "onboarding_welcome" | "billing" | "asset_event" | "monthly_digest" | "daily_brief";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  category: EmailCategory;
  idempotencyKey: string;
  /** URL de désabonnement en un clic (obligatoire pour les e-mails non transactionnels) */
  unsubscribeUrl?: string;
}

export type EmailSendResult =
  /** replayed = le fournisseur signale que ce message (même clé d'idempotence) était déjà parti */
  | { status: "sent"; providerMessageId: string | null; replayed: boolean }
  | { status: "suppressed" }
  /** 429 : à réessayer plus tard, sans compter comme un échec */
  | { status: "rate_limited" }
  | { status: "failed"; error: string };

interface EmailProvider {
  readonly name: string;
  send(message: EmailMessage, from: string): Promise<EmailSendResult>;
}

class ResendProvider implements EmailProvider {
  readonly name = "resend";
  constructor(private readonly apiKey: string) {}

  async send(message: EmailMessage, from: string): Promise<EmailSendResult> {
    const headers: Record<string, string> = {};
    if (message.unsubscribeUrl) {
      headers["List-Unsubscribe"] = `<${message.unsubscribeUrl}>`;
      headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
    }
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": message.idempotencyKey.slice(0, 256),
      },
      body: JSON.stringify({
        from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
        headers,
        tags: [{ name: "category", value: message.category }],
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status === 429) return { status: "rate_limited" };
    // 409 : même clé d'idempotence déjà utilisée (envoi précédent réussi ou en cours) => pas de doublon
    if (res.status === 409) return { status: "sent", providerMessageId: null, replayed: true };
    if (!res.ok) return { status: "failed", error: `Resend HTTP ${res.status}` };
    const json = (await res.json().catch(() => ({}))) as { id?: string };
    return {
      status: "sent",
      providerMessageId: json.id ?? null,
      replayed: res.headers.get("idempotent-replayed") === "true",
    };
  }
}

/** Aucun envoi réel : journalise une version masquée (dev / préprod). */
class ConsoleProvider implements EmailProvider {
  readonly name = "console";
  async send(message: EmailMessage): Promise<EmailSendResult> {
    console.info(JSON.stringify({ email: "[console]", to: maskEmail(message.to), subject: message.subject, category: message.category }));
    return { status: "sent", providerMessageId: null, replayed: false };
  }
}

class NotImplementedProvider implements EmailProvider {
  constructor(readonly name: string) {}
  async send(): Promise<EmailSendResult> {
    return { status: "failed", error: `Fournisseur ${this.name} non implémenté (Brique 4)` };
  }
}

function getProvider(): EmailProvider {
  const name = (optionalServerEnv("EMAIL_PROVIDER") ?? "resend").toLowerCase();
  if (name === "resend") {
    const key = optionalServerEnv("RESEND_API_KEY");
    return key ? new ResendProvider(key) : new ConsoleProvider();
  }
  if (name === "brevo" || name === "postmark") return new NotImplementedProvider(name);
  return new ConsoleProvider();
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function maskEmail(email: string): string {
  const [local = "", domain = ""] = normalizeEmail(email).split("@");
  return `${local.slice(0, 1)}***@${domain}`;
}

function emailHash(email: string): string {
  return createHash("sha256").update(normalizeEmail(email)).digest("hex");
}

const SUPPRESSION_KEY = "ah:email:suppressed:v1";

export type SuppressionReason = "hard_bounce" | "complaint" | "unsubscribe";

export async function suppressEmail(email: string, reason: SuppressionReason): Promise<void> {
  // 1. Base (source de vérité, survit à une purge Redis) : neutralise aussi les alertes en attente
  if (reason !== "unsubscribe") {
    const { error } = await createSupabaseAdminClient().rpc("suppress_email_address", { p_email: email, p_reason: reason });
    if (error) throw new Error(`suppress_email_address: ${error.message}`);
  }
  // 2. Redis (vérification rapide avant chaque envoi, y compris adresses sans compte)
  await getRedis().exec(["SADD", SUPPRESSION_KEY, emailHash(email)]);
  captureWarning("Adresse e-mail exclue des envois", { reason, email: maskEmail(email) });
}

export async function isSuppressed(email: string): Promise<boolean> {
  try {
    return (await getRedis().exec<number>(["SISMEMBER", SUPPRESSION_KEY, emailHash(email)])) === 1;
  } catch (error) {
    captureError(error, { where: "email.isSuppressed" });
    return false;
  }
}

export async function sendEmail(message: EmailMessage): Promise<EmailSendResult> {
  if (await isSuppressed(message.to)) return { status: "suppressed" };
  const from = optionalServerEnv("EMAIL_FROM") ?? "Aurévia Horizon <no-reply@example.com>";
  try {
    const result = await getProvider().send(message, from);
    if (result.status === "failed") captureWarning("Échec d'envoi d'e-mail", { category: message.category, error: result.error });
    return result;
  } catch (error) {
    captureError(error, { where: "sendEmail", category: message.category });
    return { status: "failed", error: "exception" };
  }
}
