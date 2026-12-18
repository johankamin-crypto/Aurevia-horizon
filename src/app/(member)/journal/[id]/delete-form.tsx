"use client";

import { useActionState } from "react";
import { deleteJournalEntry } from "../actions";
import { initialActionState } from "@/lib/actions";
import { FormMessage, SubmitButton, ActionForm } from "@/components/ui";
import { useI18n } from "@/components/i18n-provider";

export function DeleteEntryForm({ entryId }: { entryId: string }) {
  const [state, formAction] = useActionState(deleteJournalEntry.bind(null, entryId), initialActionState);
  const { t } = useI18n();
  const D = t.journal.deleteForm;
  return (
    <ActionForm action={formAction} className="space-y-3">
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="confirm" className="mt-0.5 h-4 w-4" />
        {D.confirm}
      </label>
      <FormMessage state={state} />
      <SubmitButton variant="danger" pendingLabel={D.deleting}>
        {D.submit}
      </SubmitButton>
    </ActionForm>
  );
}
