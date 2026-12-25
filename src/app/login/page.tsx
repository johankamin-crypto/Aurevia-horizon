import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";
import { BrandMark } from "@/components/brand";
import { getCurrentUserId } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { optionalServerEnv } from "@/lib/env.server";
import { safeNextPath } from "@/lib/safe-redirect";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ signup?: string }> }): Promise<Metadata> {
  const [{ t }, { signup }] = await Promise.all([getI18n(), searchParams]);
  return { title: signup === "1" && optionalServerEnv("PUBLIC_SIGNUP_ENABLED")==="true" ? t.common.login.signupTitle : t.common.login.title, robots: { index: false, follow: true } };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; signup?: string }> }) {
  const { next, error, signup } = await searchParams;
  const target = safeNextPath(next);
  if (await getCurrentUserId()) redirect(target);
  const { t } = await getI18n();
  // Arrivée depuis « Commencer » ou « Voir l'offre » : la création de compte passe en premier
  const signupEnabled=optionalServerEnv("PUBLIC_SIGNUP_ENABLED")==="true";
  const signupFirst = signup === "1" && signupEnabled;

  return (
    <div className="mx-auto max-w-md overflow-hidden rounded-2xl border border-line bg-white sm:mt-6">
      <div className="flex items-center justify-center bg-nuit py-7 text-white">
        <BrandMark className="h-11 w-11" />
      </div>
      <div className="horizon-line" />
      <div className="p-6 sm:p-8">
        <h1 className="text-3xl">{signupFirst ? t.common.login.signupTitle : t.common.login.title}</h1>
        <p className="mb-6 mt-2 text-sm text-ink-soft">{signupFirst ? t.common.login.signupIntro : t.common.login.intro}</p>
        {!signupEnabled && <p role="status" className="mb-4 text-sm text-ink-soft">{t.common.login.betaClosed}</p>}
        {error && (
          <p role="alert" className="mb-4 rounded-[10px] bg-red-50 px-3 py-2 text-sm text-red-800">
            {t.common.login.invalidLink}
          </p>
        )}
        <LoginForm next={target} startWithSignup={signupFirst} />
      </div>
    </div>
  );
}
