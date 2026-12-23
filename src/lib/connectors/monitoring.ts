import "server-only";
import { optionalServerEnv } from "@/lib/env.server";

/**
 * Supervision des erreurs — prêt pour Sentry.
 * Aujourd'hui : log JSON structuré (visible dans les logs Vercel).
 * Pour activer Sentry : `npm i @sentry/nextjs`, renseigner SENTRY_DSN,
 * puis remplacer le corps de `report()` par `Sentry.captureException`.
 *
 * Toute donnée potentiellement personnelle ou secrète est masquée avant envoi.
 */

const SENSITIVE_KEY = /e-?mail|password|passwd|secret|token|authorization|cookie|api[-_]?key|card|iban|signature|phone|address/i;
const EMAIL_IN_TEXT = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const SECRET_IN_TEXT = /\b(sk|rk|whsec|pk)_(live|test)?_?[A-Za-z0-9]{8,}\b|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g;
// Jetons « Bearer … » et affectations KEY=valeur (ex. variable d'environnement mal collée)
const BEARER_IN_TEXT = /Bearer\s+[^\s"',]+/gi;
const ASSIGNED_SECRET = /\b([A-Z0-9_]*(?:TOKEN|SECRET|KEY|PASSWORD)[A-Z0-9_]*)\s*=\s*"?[^\s"]+"?/g;

export function scrub(value: unknown, depth = 0): unknown {
  if (depth > 5) return "[profondeur max]";
  if (typeof value === "string") {
    return value
      .replace(ASSIGNED_SECRET, "$1=[secret]")
      .replace(BEARER_IN_TEXT, "Bearer [secret]")
      .replace(EMAIL_IN_TEXT, "[email]")
      .replace(SECRET_IN_TEXT, "[secret]")
      .slice(0, 2000);
  }
  if (Array.isArray(value)) return value.slice(0, 50).map((v) => scrub(v, depth + 1));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = SENSITIVE_KEY.test(k) ? "[masqué]" : scrub(v, depth + 1);
    }
    return out;
  }
  return value;
}

type Level = "error" | "warning" | "info";

function report(level: Level, message: string, context: Record<string, unknown>) {
  const line = JSON.stringify({
    level,
    message: scrub(message),
    context: scrub(context),
    env: optionalServerEnv("SENTRY_ENVIRONMENT") ?? process.env.NODE_ENV,
    at: new Date().toISOString(),
  });
  if (level === "error") console.error(line);
  else if (level === "warning") console.warn(line);
  else console.info(line);
}

export function captureError(error: unknown, context: Record<string, unknown> = {}): void {
  let message: string;
  const extra: Record<string, unknown> = {};
  if (error instanceof Error) {
    message = `${error.name}: ${error.message}`;
    extra.stack = error.stack?.split("\n").slice(0, 6);
  } else if (error && typeof error === "object" && "message" in error) {
    // PostgrestError & co. (objets simples, pas des instances d'Error)
    const e = error as { message?: unknown; code?: unknown };
    message = String(e.message);
    extra.code = e.code;
  } else {
    message = String(error);
  }
  report("error", message, { ...context, ...extra });
}

export function captureWarning(message: string, context: Record<string, unknown> = {}): void {
  report("warning", message, context);
}
