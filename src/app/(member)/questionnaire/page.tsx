import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { localizedCourses } from "@/lib/learn/catalog";
import { getMyProgress } from "@/lib/learn/progress";
import { INTEREST_TOPICS, KNOWLEDGE_TOPICS, SITUATIONS, isEmptyProfile, normalizeLearningProfile, suggestedCourseOrder } from "@/lib/learn/path";
import { USER_LEVELS } from "@/lib/domain/enums";
import { clearLearningProfile, saveLearningProfile } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.guide.questionnaire.metaTitle };
}

export default async function QuestionnairePage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string; cleared?: string }> }) {
  const { profile } = await requireUser("/questionnaire");
  const { saved, error, cleared } = await searchParams;
  const { t, locale } = await getI18n();
  const Q = t.guide.questionnaire;

  const supabase = await createSupabaseServerClient();
  const [{ data: row }, progress] = await Promise.all([
    supabase.from("learning_profiles").select("knowledge, interests, situation").maybeSingle(),
    getMyProgress(profile.id),
  ]);
  const learning = normalizeLearningProfile(row);
  const hasProfile = Boolean(row) && !isEmptyProfile(learning);
  const courses = localizedCourses(locale);
  const order = suggestedCourseOrder(profile.self_declared_level, learning)
    .map((code) => courses.find((c) => c.code === code))
    .filter((c): c is (typeof courses)[number] => Boolean(c));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">{Q.title}</h1>
        <p className="text-sm text-ink-soft">{Q.intro}</p>
        <p className="text-xs font-bold text-ink-soft">{Q.privacy}</p>
      </div>

      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          {Q.error}
        </p>
      )}
      {cleared && (
        <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {Q.resetDone}
        </p>
      )}

      <form action={saveLearningProfile} className="space-y-5">
        <fieldset className="card space-y-2">
          <legend className="label px-1">{Q.levelLabel}</legend>
          <select name="level" aria-label={Q.levelLabel} className="field sm:w-72" defaultValue={profile.self_declared_level ?? ""}>
            <option value="">{Q.noAnswer}</option>
            {USER_LEVELS.map((l) => (
              <option key={l} value={l}>
                {t.labels.level[l]}
              </option>
            ))}
          </select>
        </fieldset>

        <fieldset className="card space-y-1">
          <legend className="label px-1">{Q.knowledgeLabel}</legend>
          {KNOWLEDGE_TOPICS.map((k) => (
            <label key={k} className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" name="knowledge" value={k} defaultChecked={learning.knowledge.includes(k)} className="h-5 w-5" />
              {Q.knowledge[k]}
            </label>
          ))}
        </fieldset>

        <fieldset className="card space-y-1">
          <legend className="label px-1">{Q.interestsLabel}</legend>
          {INTEREST_TOPICS.map((k) => (
            <label key={k} className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" name="interests" value={k} defaultChecked={learning.interests.includes(k)} className="h-5 w-5" />
              {Q.interests[k]}
            </label>
          ))}
        </fieldset>

        <fieldset className="card space-y-1">
          <legend className="label px-1">{Q.situationLabel}</legend>
          {SITUATIONS.map((s) => (
            <label key={s} className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm">
              <input type="radio" name="situation" value={s} defaultChecked={learning.situation === s} className="h-5 w-5" />
              {Q.situation[s]}
            </label>
          ))}
          <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm text-ink-soft">
            <input type="radio" name="situation" value="" defaultChecked={learning.situation === null} className="h-5 w-5" />
            {Q.noAnswer}
          </label>
        </fieldset>

        <button type="submit" className="btn">
          {Q.submit}
        </button>
      </form>

      <section id="parcours" className="card space-y-3" aria-labelledby="path-title">
        {saved && (
          <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {Q.saved}
          </p>
        )}
        <h2 id="path-title" className="text-xl">
          {Q.pathTitle}
        </h2>
        <p className="text-sm text-ink-soft">{Q.pathIntro}</p>
        <ol className="space-y-2">
          {order.map((c, i) => {
            const done = progress.get(c.code)?.completed;
            return (
              <li key={c.code} className="flex items-center justify-between gap-3 rounded-2xl bg-paper px-4 py-3">
                <span className="min-w-0 text-sm">
                  <span className="font-bold text-ink-soft">{i + 1}.</span> <span className="font-bold">{c.code}</span> · {c.title}
                </span>
                {done ? (
                  <span className="badge shrink-0 bg-emerald-50 text-emerald-800">{Q.done}</span>
                ) : (
                  <Link href={`/learn/${c.slug}`} className="shrink-0 text-sm font-bold text-gold underline-offset-4 hover:underline">
                    {Q.openCourse}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
        {learning.interests.includes("real_estate") && <p className="text-xs text-ink-soft">{Q.realEstateNote}</p>}
        <Link href="/guide" className="btn-secondary inline-flex">
          {Q.askGuide}
        </Link>
      </section>

      {hasProfile && (
        <form action={clearLearningProfile} className="flex justify-end">
          <button type="submit" className="min-h-[44px] text-sm font-bold text-ink-soft underline-offset-4 hover:underline">
            {Q.reset}
          </button>
        </form>
      )}
    </div>
  );
}
