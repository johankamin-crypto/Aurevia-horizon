import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { safeNextPath } from "@/lib/safe-redirect";
import { PasswordForm } from "./password-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.common.login.changeTitle };
}

/**
 * Choix du mot de passe : obligatoire après la première connexion par lien,
 * proposé après un « mot de passe oublié », accessible ensuite depuis le compte.
 */
export default async function PasswordPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  await requireUser("/account/password");
  const { next } = await searchParams;
  const target = next ? safeNextPath(next) : null;
  const { t } = await getI18n();
  const L = t.common.login;

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  const hasPassword = data.user?.user_metadata?.password_set === true;

  return (
    <div className="mx-auto max-w-md space-y-5">
      <div className="card space-y-2">
        <h1 className="text-3xl">{hasPassword ? L.changeTitle : L.setTitle}</h1>
        <p className="text-sm text-ink-soft">{hasPassword ? L.changeIntro : L.setIntro}</p>
        <div className="pt-2">
          <PasswordForm next={target} />
        </div>
      </div>
      {hasPassword && target && (
        <p className="text-center">
          <Link href={target} className="text-sm font-bold text-gold underline">
            {L.later}
          </Link>
        </p>
      )}
    </div>
  );
}
