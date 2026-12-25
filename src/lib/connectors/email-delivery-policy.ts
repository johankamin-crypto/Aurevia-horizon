export type DeliveryOutcome =
 | { status: "sent"; providerMessageId: string; replayed: boolean }
 | { status: "rate_limited" }
 | { status: "failed"; error: string };

/** Resend returns the original email id on successful replay. HTTP 409 alone is never confirmation. */
export function classifyResendResponse(status: number, body: unknown, replayHeader: string | null): DeliveryOutcome {
  const data = body && typeof body === "object" ? body as { id?:unknown; name?:unknown; code?:unknown } : {};
  if (status === 429) return { status: "rate_limited" };
  if (status === 409) {
    if (data.name === "concurrent_idempotent_requests" || data.code === "concurrent_idempotent_requests") return { status: "rate_limited" };
    return { status: "failed", error: "resend_idempotency_conflict" };
  }
  if (status < 200 || status >= 300) return { status: "failed", error: `Resend HTTP ${status}` };
  if (typeof data.id !== "string" || !data.id.trim()) return { status: "failed", error: "resend_confirmation_missing" };
  return { status: "sent", providerMessageId: data.id, replayed: replayHeader === "true" };
}
