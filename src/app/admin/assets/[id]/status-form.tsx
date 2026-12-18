"use client";

import { useActionState } from "react";
import { changeAssetStatus } from "../actions";
import { initialActionState } from "@/lib/actions";
import { ASSET_STATUS_TRANSITIONS, LABELS, type PublishedStatus } from "@/lib/domain/enums";
import { ActionForm, FormMessage, usePending } from "@/components/ui";

const VERBS: Record<PublishedStatus, string> = {
  draft: "Repasser en brouillon",
  review: "Envoyer en relecture",
  published: "Publier",
  archived: "Archiver",
};

/** Le bouton cliqué transmet sa valeur (name="status") avec le formulaire. */
function StatusButton({ target }: { target: PublishedStatus }) {
  const pending = usePending();
  return (
    <button type="submit" name="status" value={target} disabled={pending} className={target === "published" ? "btn" : target === "archived" ? "btn-danger" : "btn-secondary"}>
      {VERBS[target]}
    </button>
  );
}

export function AssetStatusForm({ assetId, current, publishable }: { assetId: string; current: PublishedStatus; publishable: boolean }) {
  const [state, formAction] = useActionState(changeAssetStatus, initialActionState);
  const targets = ASSET_STATUS_TRANSITIONS[current];

  return (
    <ActionForm action={formAction} className="space-y-3">
      <input type="hidden" name="asset_id" value={assetId} />
      <p className="text-sm">
        Statut actuel : <strong>{LABELS.publishedStatus[current]}</strong>
      </p>
      <input name="note" maxLength={500} className="field" placeholder="Note de relecture (enregistrée dans l'audit)" />
      <div className="flex flex-wrap gap-2">
        {targets.map((t) => (
          <StatusButton key={t} target={t} />
        ))}
      </div>
      {targets.includes("published") && !publishable && (
        <p className="text-xs text-amber-800">La publication sera refusée tant que la liste de contrôle n&apos;est pas complète.</p>
      )}
      <FormMessage state={state} />
    </ActionForm>
  );
}
