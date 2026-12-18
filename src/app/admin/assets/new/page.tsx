import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { saveAsset } from "../actions";
import { AssetForm } from "../asset-form";

export const metadata = { title: "Nouvelle fiche" };

export default async function NewAssetPage() {
  await requireAdmin();
  return (
    <div className="space-y-4">
      <Link href="/admin/assets" className="text-sm text-slate-500 hover:text-ink">
        ← Fiches
      </Link>
      <div className="card">
        <h1 className="mb-1 text-xl font-semibold">Nouvelle fiche</h1>
        <p className="mb-6 text-sm text-ink-soft">La fiche est créée en brouillon, invisible des membres jusqu&apos;à sa publication.</p>
        <AssetForm action={saveAsset.bind(null, null)} submitLabel="Créer le brouillon" />
      </div>
    </div>
  );
}
