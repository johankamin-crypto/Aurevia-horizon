import "server-only";
import { createHash, createHmac } from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { optionalServerEnv } from "@/lib/env.server";
import { sendEmail } from "@/lib/connectors/email";
import { clientIp, rateLimit } from "@/lib/connectors/rate-limit";
import { captureWarning } from "@/lib/connectors/monitoring";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { declarationText, receiptEmail, type WithdrawalFields, type WithdrawalReceipt } from "./model";

export function withdrawalEnabled(): boolean {
  return optionalServerEnv("WITHDRAWAL_REQUESTS_ENABLED") === "true";
}
// Even with the form enabled, no message leaves the application unless every
// release control is deliberately enabled. ConsoleProvider is never treated as delivery.
export function withdrawalEmailEnabled(): boolean {
  return withdrawalEnabled() && optionalServerEnv("OUTBOUND_EMAIL_ENABLED") === "true" &&
    optionalServerEnv("EMAIL_PROVIDER")?.toLowerCase() === "resend" &&
    !!optionalServerEnv("RESEND_API_KEY") && !!optionalServerEnv("EMAIL_FROM");
}

type ReceiptStatus = "pending" | "sending" | "sent" | "failed" | "suppressed";
export type RecordResult =
  | { ok: true; receipt: WithdrawalReceipt; emailed: boolean }
  | { ok: false; reason: "disabled" | "limited" | "failed" };

export async function registerWithdrawal(fields: WithdrawalFields & { requestId: string }, locale: Locale): Promise<RecordResult> {
  if (!withdrawalEnabled()) return { ok: false, reason: "disabled" };
  const secret = optionalServerEnv("CRON_SECRET");
  if (!secret) return { ok: false, reason: "failed" };
  const declaration = declarationText(fields, locale);
  const fingerprint = createHash("sha256").update(JSON.stringify([locale, declaration])).digest("hex");
  const ipDigest = createHmac("sha256", secret).update("withdrawal-ip:" + await clientIp()).digest("hex");
  // Reuse the billing abuse window with a distinct HMAC identifier; no IP stored in the durable register.
  if (!(await rateLimit("billing", "withdrawal:" + ipDigest)).allowed) return { ok:false, reason:"limited" };
  const db = createSupabaseAdminClient();
  const { data, error } = await db.rpc("record_withdrawal_request", {
    p_id: fields.requestId, p_fingerprint: fingerprint,
    p_receipt_email: fields.receiptEmail, p_locale: locale, p_declaration: declaration,
  });
  if (error || !data || data.id !== fields.requestId || typeof data.submittedAt !== "string") {
    // Never log a declaration or raw PostgREST error containing inputs.
    captureWarning("Withdrawal registration failed", { code: error?.code ?? "bad_response" });
    return { ok:false, reason: error?.message?.includes("WITHDRAWAL_RATE_LIMIT") ? "limited" : "failed" };
  }
  const receipt: WithdrawalReceipt = { id: data.id, submittedAt: new Date(data.submittedAt).toISOString(), declaration };
  let emailed = data.receiptStatus === "sent";
  // A stored declaration survives email failure. The acknowledgement is immediately
  // downloadable; the receipt outbox and admin worklist allow delivery to be retried.
  if (!emailed && withdrawalEmailEnabled()) {
    try { emailed = await dispatchWithdrawalReceipt(fields.requestId) === "sent"; }
    catch { captureWarning("Withdrawal receipt delivery needs review", { requestId: fields.requestId }); }
  }
  return { ok:true, receipt, emailed };
}

interface Claimed { id:string; claim_token:string; locale:string; declaration:string; submitted_at:string; receipt_email:string; }

export async function dispatchWithdrawalReceipt(id: string | null = null): Promise<ReceiptStatus | "disabled" | "empty"> {
  if (!withdrawalEmailEnabled()) return "disabled";
  const db = createSupabaseAdminClient();
  const { data, error } = await db.rpc("claim_withdrawal_receipt", { p_id: id });
  if (error) throw new Error("withdrawal receipt claim failed");
  const row = (Array.isArray(data) ? data[0] : null) as Claimed | null;
  if (!row) return "empty";
  let outcome: ReceiptStatus = "failed";
  let providerId: string | null = null;
  try {
    const message = receiptEmail({ id:row.id, submittedAt:new Date(row.submitted_at).toISOString(), declaration:row.declaration }, isLocale(row.locale) ? row.locale : "fr");
    const result = await sendEmail({ ...message, to:row.receipt_email, category:"billing", idempotencyKey:"withdrawal-receipt-" + row.id });
    if (result.status === "sent" && result.providerMessageId?.trim() && result.providerMessageId.length <= 200) {
      outcome="sent"; providerId=result.providerMessageId;
    } else if (result.status === "suppressed") outcome="suppressed";
  } catch { /* preserve receipt and retry or manual follow-up */ }
  const finish = await db.rpc("finish_withdrawal_receipt", {
    p_id:row.id, p_claim_token:row.claim_token, p_status:outcome, p_provider_message_id:providerId,
  });
  if (finish.error || finish.data !== true) throw new Error("withdrawal receipt finish failed");
  return outcome;
}
