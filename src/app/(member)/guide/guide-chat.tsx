"use client";

import Link from "next/link";
import { Fragment, useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { askGuide, clearGuide } from "./actions";
import { initialActionState } from "@/lib/actions";
import { AGENT_MAX_QUESTION_CHARS } from "@/lib/agent/config";

export interface GuideMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  flagged: boolean;
}

interface Labels {
  empty: string;
  suggestionsLabel: string;
  suggestions: string[];
  inputLabel: string;
  placeholder: string;
  send: string;
  sending: string;
  you: string;
  guide: string;
  remaining: string;
  quota: string;
  flaggedNote: string;
  clear: string;
  clearConfirm: string;
}

/** Chemins internes cités par le guide (ex. « /learn/b2 ») rendus cliquables ; tout le reste reste du texte. */
const INTERNAL_PATH = /(\/(?:learn|glossaire|assets|journal|overlap|account|questionnaire|upgrade)(?:\/[a-z0-9-]+)?)/g;

function RichText({ text }: { text: string }) {
  const parts = text.split(INTERNAL_PATH);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <Link key={i} href={part} className="font-bold text-gold underline underline-offset-4">
            {part}
          </Link>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

function Bubble({ role, who, children }: { role: "user" | "assistant"; who: string; children: React.ReactNode }) {
  const mine = role === "user";
  return (
    <li className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${mine ? "bg-ink text-white" : "border border-slate-200 bg-white text-ink"}`}>
        <p className={`mb-1 text-xs font-bold ${mine ? "text-white/70" : "text-gold"}`}>{who}</p>
        <div className="whitespace-pre-line break-words">{children}</div>
      </div>
    </li>
  );
}

/** Question en cours d'envoi + indicateur « le guide réfléchit », lus depuis le formulaire. */
function PendingExchange({ labels }: { labels: Labels }) {
  const { pending, data } = useFormStatus();
  if (!pending) return null;
  const q = data?.get("question");
  return (
    <>
      {typeof q === "string" && q.trim() && (
        <Bubble role="user" who={labels.you}>
          {q.trim()}
        </Bubble>
      )}
      <li className="flex justify-start" aria-live="polite">
        <p className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-ink-soft">{labels.sending}</p>
      </li>
    </>
  );
}

function SendButton({ label, disabled }: { label: string; disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn" disabled={pending || disabled}>
      {label}
    </button>
  );
}

export function GuideChat({ messages, remaining, labels }: { messages: GuideMessage[]; remaining: number; labels: Labels }) {
  const [state, action] = useActionState(askGuide, initialActionState);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const exhausted = remaining <= 0;

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, state]);

  return (
    <section className="card space-y-4">
      <form ref={formRef} action={action} className="space-y-4">
        <ol className="space-y-3" aria-live="polite">
          {messages.length === 0 && <li className="text-sm text-ink-soft">{labels.empty}</li>}
          {messages.map((m) => (
            <Bubble key={m.id} role={m.role} who={m.role === "user" ? labels.you : labels.guide}>
              {m.role === "assistant" ? <RichText text={m.content} /> : m.content}
              {m.flagged && <span className="mt-2 block text-xs text-ink-soft">{labels.flaggedNote}</span>}
            </Bubble>
          ))}
          <PendingExchange labels={labels} />
        </ol>
        <div ref={endRef} />

        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-xs font-bold text-ink-soft">{labels.suggestionsLabel}</p>
            <div className="flex flex-wrap gap-2">
              {labels.suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="min-h-[44px] rounded-full border border-slate-200 bg-paper px-4 py-2 text-left text-sm text-ink hover:border-gold"
                  onClick={() => {
                    if (inputRef.current) {
                      inputRef.current.value = s;
                      inputRef.current.focus();
                    }
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {state.message && (
          <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {state.message}
          </p>
        )}

        <div className="space-y-2 border-t border-slate-200 pt-4">
          <label htmlFor="question" className="label">
            {labels.inputLabel}
          </label>
          <textarea
            ref={inputRef}
            id="question"
            name="question"
            rows={3}
            required
            maxLength={AGENT_MAX_QUESTION_CHARS}
            placeholder={labels.placeholder}
            className="field"
            disabled={exhausted}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) formRef.current?.requestSubmit();
            }}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-soft">{exhausted ? labels.quota : labels.remaining}</p>
            <SendButton label={labels.send} disabled={exhausted} />
          </div>
        </div>
      </form>

      {messages.length > 0 && (
        <form
          action={clearGuide}
          onSubmit={(e) => {
            if (!window.confirm(labels.clearConfirm)) e.preventDefault();
          }}
          className="flex justify-end"
        >
          <button type="submit" className="min-h-[44px] text-sm font-bold text-ink-soft underline-offset-4 hover:underline">
            {labels.clear}
          </button>
        </form>
      )}
    </section>
  );
}
