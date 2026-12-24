import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/config";
import { agentDailyLimit, AGENT_RETENTION_DAYS } from "@/lib/agent/config";
import { aiFeaturesEnabled } from "@/lib/agent/availability";
import { GuideChat, type GuideMessage } from "./guide-chat";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.guide.chat.metaTitle };
}

/** Début de la journée en cours dans le fuseau du membre (affichage du compteur ; la base fait foi). */
function startOfDayIso(timeZone: string): string {
  const now = new Date();
  try {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
        .formatToParts(now)
        .map((p) => [p.type, p.value]),
    );
    const localAsUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
    const offset = localAsUtc - now.getTime();
    const localMidnightAsUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
    return new Date(localMidnightAsUtc - offset).toISOString();
  } catch {
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
  }
}

export default async function GuidePage() {
  const { profile } = await requireUser("/guide");
  const { t } = await getI18n();
  const C = t.guide.chat;

  if (!aiFeaturesEnabled()) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <h1 className="text-2xl font-semibold">{C.title}</h1>
        <section className="card space-y-3">
          <h2 className="font-semibold">{C.comingSoonTitle}</h2>
          <p className="text-sm text-ink-soft">{C.comingSoonText}</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/learn" className="btn">
              {t.common.nav.learn}
            </Link>
            <Link href="/glossaire" className="btn-secondary">
              {t.common.nav.glossary}
            </Link>
            <Link href="/questionnaire" className="btn-secondary">
              {C.profileLink}
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();

  const since = new Date(Date.now() - AGENT_RETENTION_DAYS * 86_400_000).toISOString();
  const [messagesRes, todayRes, learningRes] = await Promise.all([
    supabase.from("agent_messages").select("id, role, content, flagged").gte("created_at", since).order("id", { ascending: false }).limit(60),
    supabase.from("agent_messages").select("id", { count: "exact", head: true }).eq("role", "user").gte("created_at", startOfDayIso(profile.timezone || "Europe/Paris")),
    supabase.from("learning_profiles").select("user_id").maybeSingle(),
  ]);

  const messages = ((messagesRes.data ?? []) as GuideMessage[]).reverse();
  const dailyLimit = agentDailyLimit(profile);
  const remaining = Math.max(0, dailyLimit - (todayRes.count ?? 0));

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">{C.title}</h1>
        <p className="text-sm text-ink-soft">{C.intro}</p>
        {!learningRes.data && (
          <p className="text-sm text-ink-soft">
            {C.profileHint}{" "}
            <Link href="/questionnaire" className="font-bold text-gold underline-offset-4 hover:underline">
              {C.profileLink}
            </Link>
          </p>
        )}
      </div>

      <GuideChat
        messages={messages}
        remaining={remaining}
        labels={{
          empty: C.empty,
          suggestionsLabel: C.suggestionsLabel,
          suggestions: [...C.suggestions],
          inputLabel: C.inputLabel,
          placeholder: C.placeholder,
          send: C.send,
          sending: C.sending,
          you: C.you,
          guide: C.guide,
          remaining: fmt(C.remaining, { n: remaining, limit: dailyLimit }),
          quota: fmt(C.quota, { limit: dailyLimit }),
          flaggedNote: C.flaggedNote,
          clear: C.clear,
          clearConfirm: C.clearConfirm,
        }}
      />

      <p role="note" className="rounded-xl bg-paper px-4 py-3 text-xs leading-relaxed text-ink-soft">
        {C.notAdvice} {C.retention}
      </p>
    </div>
  );
}
