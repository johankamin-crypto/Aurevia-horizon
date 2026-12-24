import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { hasPaidAccess } from "@/lib/auth/entitlements";
import { UpgradeCta } from "@/components/upgrade-cta";
import { USER_LEVELS, type OnboardingPath } from "@/lib/domain/enums";
import { fmt } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { chooseOnboarding } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.learn.onboarding.metaTitle };
}

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { profile } = await requireUser("/onboarding");
  const { error } = await searchParams;
  const { t } = await getI18n();
  const O = t.learn.onboarding;

  const doors: Array<{ path: OnboardingPath; title: string; text: string; cta: string }> = [
    { path: "full", title: O.fullTitle, text: O.fullText, cta: O.fullCta },
    { path: "express", title: O.expressTitle, text: O.expressText, cta: O.expressCta },
    { path: "direct", title: O.directTitle, text: O.directText, cta: O.directCta },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">{O.title}</h1>
        <p className="text-sm text-ink-soft">{O.intro}</p>
        {profile.onboarding_path && <p className="text-xs text-slate-500">{fmt(O.current, { path: t.labels.onboardingPath[profile.onboarding_path] })}</p>}
        {error && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
            {O.error}
          </p>
        )}
      </div>

      {/* Un seul formulaire : le bouton cliqué transmet la porte d'entrée choisie */}
      <form action={chooseOnboarding} className="space-y-6">
        <div className="card">
          <label htmlFor="self_declared_level" className="label">
            {O.levelQuestion} <span className="font-normal text-slate-500">{O.optional}</span>
          </label>
          <select id="self_declared_level" name="self_declared_level" className="field sm:w-72" defaultValue={profile.self_declared_level ?? ""}>
            <option value="">{O.noAnswer}</option>
            {USER_LEVELS.map((l) => (
              <option key={l} value={l}>
                {t.labels.level[l]}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {doors.map((d) => (
            <div key={d.path} className={`card flex flex-col gap-3 ${profile.onboarding_path === d.path ? "border-gold" : ""}`}>
              <h2 className="font-semibold">{d.title}</h2>
              <p className="flex-1 text-sm text-ink-soft">{d.text}</p>
              <button type="submit" name="path" value={d.path} className={d.path === "full" ? "btn" : "btn-secondary"}>
                {d.cta}
              </button>
            </div>
          ))}
        </div>
      </form>

      <a href="/questionnaire" className="card flex flex-wrap items-center justify-between gap-3 hover:border-bleu-soft">
        <span className="text-sm text-ink-soft">{t.guide.questionnaire.intro}</span>
        <span className="btn-secondary">{t.guide.questionnaire.cta}</span>
      </a>

      {!hasPaidAccess(profile) && <UpgradeCta variant="card" />}

      <p className="text-xs text-slate-500">{O.footer}</p>
    </div>
  );
}
