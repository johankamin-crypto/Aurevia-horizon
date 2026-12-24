import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.common.notFound.title, robots: { index: false, follow: false } };
}

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <div className="card mx-auto max-w-md text-center">
      <h1 className="text-xl font-semibold">{t.common.notFound.title}</h1>
      <p className="mt-2 text-sm text-ink-soft">{t.common.notFound.body}</p>
      <Link href="/" className="btn mt-4">
        {t.common.notFound.home}
      </Link>
    </div>
  );
}
