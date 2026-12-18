import type { Metadata } from "next";
import Link from "next/link";
import { requireFeature } from "@/lib/auth/session";
import { getPublishedAssetOptions } from "@/lib/journal/queries";
import { createJournalEntry } from "../actions";
import { JournalEntryForm } from "../entry-form";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.journal.form.newMetaTitle };
}

export default async function NewJournalEntryPage({ searchParams }: { searchParams: Promise<{ asset?: string }> }) {
  const { asset } = await searchParams;
  const { profile } = await requireFeature("journal", asset ? `/journal/new?asset=${encodeURIComponent(asset)}` : "/journal/new");
  const assets = await getPublishedAssetOptions();
  const { t } = await getI18n();
  const F = t.journal.form;
  // Seul un identifiant présent dans le catalogue publié est retenu
  const defaultAssetId = assets.some((a) => a.id === asset) ? asset : undefined;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/journal" className="text-sm text-slate-500 hover:text-ink">
        {F.back}
      </Link>
      <div className="card">
        <h1 className="mb-1 text-xl font-semibold">{F.newTitle}</h1>
        <p className="mb-6 text-sm text-ink-soft">{F.newIntro}</p>
        {assets.length === 0 ? (
          <p className="text-sm text-slate-500">{F.emptyCatalog}</p>
        ) : (
          <JournalEntryForm
            action={createJournalEntry}
            assets={assets}
            defaultAssetId={defaultAssetId}
            timezone={profile.timezone}
            submitLabel={F.create}
          />
        )}
      </div>
    </div>
  );
}
