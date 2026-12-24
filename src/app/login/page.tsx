import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";
import { BrandMark } from "@/components/brand";
import { getCurrentUserId } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { safeNextPath } from "@/lib/safe-redirect";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.common.login.title, robots: { index: false, follow: true } };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; signup?: string }> }) {
  const { next, error, signup } = await searchParams;
  const target = safeNextPath(next);
  if (await getCurrentUserId()) redirect(target);
  const { t } = await getI18n();

  return (
    <div className="mx-auto max-w-md overflow-hidden rounded-2xl border border-line bg-white sm:mt-6">
      <div className="flex items-center justify-center bg-nuit py-7 text-white">
        <BrandMark className="h-11 w-11" />
      </div>
      <div className="horizon-line" />
      <div className="p-6 sm:p-8">
        <h1 className="text-3xl">{t.common.login.title}</h1>
        <p className="mb-6 mt-2 text-sm text-ink-soft">{t.common.login.intro}</p>
        {error && (
          <p role="alert" className="mb-4 rounded-[10px] bg-red-50 px-3 py-2 text-sm text-red-800">
            {t.common.login.invalidLink}
          </p>
        )}
        <LoginForm next={target} startWithSignup={signup === "1"} />
      </div>
    </div>
  );
}
