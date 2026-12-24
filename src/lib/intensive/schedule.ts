/**
 * Calendrier de la formation intensive — module PUR (testable sans Next ni Supabase).
 * Miroir d'affichage de public.intensive_unlocked_count() (migration 013) : le cours 1
 * s'ouvre le jour du démarrage, puis un cours de plus tous les 7 jours, dans le fuseau du
 * profil. La base reste l'arbitre au moment d'enregistrer un quiz.
 */
import { INTENSIVE_LESSON_COUNT } from "./types.ts";

const DAY_MS = 86_400_000;

function safeZone(tz: string): string {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
}

/** Date locale (YYYY-MM-DD) d'un instant dans un fuseau donné. */
export function localDate(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: safeZone(timeZone), year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

function dayNumber(isoDate: string): number {
  return Math.floor(Date.parse(`${isoDate}T00:00:00Z`) / DAY_MS);
}

/** Nombre de cours ouverts (0 si la formation n'est pas démarrée). */
export function unlockedCount(startedAt: Date | string | null | undefined, timeZone: string, now: Date = new Date()): number {
  if (!startedAt) return 0;
  const start = typeof startedAt === "string" ? new Date(startedAt) : startedAt;
  if (Number.isNaN(start.getTime())) return 0;
  const days = dayNumber(localDate(now, timeZone)) - dayNumber(localDate(start, timeZone));
  return Math.min(INTENSIVE_LESSON_COUNT, Math.max(1, Math.floor(days / 7) + 1));
}

/** Date locale (YYYY-MM-DD) d'ouverture du cours n. */
export function unlockDate(n: number, startedAt: Date | string, timeZone: string): string {
  const start = typeof startedAt === "string" ? new Date(startedAt) : startedAt;
  const startDay = dayNumber(localDate(start, timeZone));
  return new Date((startDay + (n - 1) * 7) * DAY_MS).toISOString().slice(0, 10);
}
