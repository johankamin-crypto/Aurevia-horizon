import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { optionalServerEnv } from "@/lib/env.server";
import { suppressEmail } from "@/lib/connectors/email";
import { captureError } from "@/lib/connectors/monitoring";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Webhook des rebonds / plaintes (Resend, signé au format Svix).
 * Effet : l'adresse est ajoutée à la liste de suppression => plus aucun envoi.
 */

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

function verifySvixSignature(secret: string, headers: Headers, body: string): boolean {
  const id = headers.get("svix-id");
  const timestamp = headers.get("svix-timestamp");
  const signatures = headers.get("svix-signature");
  if (!id || !timestamp || !signatures) return false;

  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > 300) return false; // anti-rejeu 5 min

  const key = Buffer.from(secret.startsWith("whsec_") ? secret.slice(6) : secret, "base64");
  const expected = createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest("base64");
  return signatures.split(" ").some((part) => {
    const [version, signature] = part.split(",");
    return version === "v1" && !!signature && safeEqual(signature, expected);
  });
}

interface EmailWebhookEvent {
  type?: string;
  data?: { to?: string[] | string; bounce?: { type?: string } };
}

export async function POST(request: Request) {
  const secret = optionalServerEnv("EMAIL_WEBHOOK_SECRET");
  if (!secret) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const body = await request.text();
  if (!verifySvixSignature(secret, request.headers, body)) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  let event: EmailWebhookEvent;
  try {
    event = JSON.parse(body) as EmailWebhookEvent;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const recipients = Array.isArray(event.data?.to) ? event.data.to : event.data?.to ? [event.data.to] : [];
  try {
    if (event.type === "email.complained") {
      await Promise.all(recipients.map((to) => suppressEmail(to, "complaint")));
    } else if (event.type === "email.bounced") {
      const bounceType = event.data?.bounce?.type ?? "";
      if (!/transient|soft/i.test(bounceType)) {
        await Promise.all(recipients.map((to) => suppressEmail(to, "hard_bounce")));
      }
    }
  } catch (error) {
    captureError(error, { route: "email-webhook", type: event.type });
    return NextResponse.json({ error: "processing_failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
