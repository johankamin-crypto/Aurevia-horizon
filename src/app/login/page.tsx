import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";
import { getCurrentUserId } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { safeNextPath } from "@/lib/safe-redirect";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.common.login.title };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const target = safeNextPath(next);
  if (await getCurrentUserId()) redirect(target);
  const { t } = await getI18n();

  return (
    <div className="mx-auto max-w-md card">
      <h1 className="mb-1 text-xl font-semibold">{t.common.login.title}</h1>
      <p className="mb-4 text-sm text-ink-soft">{t.common.login.intro}</p>
      {error && (
        <p role="alert" className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          {t.common.login.invalidLink}
        </p>
      )}
      <LoginForm next={target} />
    </div>
  );
}
