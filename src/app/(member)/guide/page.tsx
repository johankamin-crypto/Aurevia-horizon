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
  const [messagesRes, quotaRes, learningRes] = await Promise.all([
    supabase.from("agent_messages").select("id, role, content, flagged").eq("user_id",profile.id).gte("created_at", since).order("id", { ascending: false }).limit(60),
    supabase.rpc("agent_usage_summary_v3"),
    supabase.from("learning_profiles").select("user_id").eq("user_id",profile.id).maybeSingle(),
  ]);

  const messages = ((messagesRes.data ?? []) as GuideMessage[]).reverse();
  const dailyLimit = agentDailyLimit(profile);
  const quota = quotaRes.data as { remaining?: number } | null;
  const remaining = quotaRes.error ? 0 : Math.max(0, Math.min(dailyLimit, quota?.remaining ?? 0));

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
