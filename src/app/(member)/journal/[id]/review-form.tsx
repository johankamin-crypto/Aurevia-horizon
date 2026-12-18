"use client";

import { useActionState, useEffect, useRef } from "react";
import { addJournalReview } from "../actions";
import { initialActionState } from "@/lib/actions";
import { CURRENCIES, type Currency } from "@/lib/domain/enums";
import { FieldError, FormMessage, SubmitButton, ActionForm } from "@/components/ui";
import { useI18n } from "@/components/i18n-provider";

export function ReviewForm({
  entryId,
  defaultPeriod,
  defaultCurrency,
}: {
  entryId: string;
  defaultPeriod: string;
  defaultCurrency: Currency;
}) {
  const [state, formAction] = useActionState(addJournalReview, initialActionState);
  const formRef = useRef<HTMLFormElement>(null);
  const { t } = useI18n();
  const R = t.journal.review;
  useEffect(() => {
    if (state.ok) formRef.current?.reset(); // on ne vide le formulaire qu'après un enregistrement réussi
  }, [state]);
  return (
    <ActionForm ref={formRef} action={formAction} className="space-y-4">
      <input type="hidden" name="journal_entry_id" value={entryId} />
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="period_month" className="label">
            {R.month}
          </label>
          <input id="period_month" name="period_month" type="month" className="field" defaultValue={defaultPeriod.slice(0, 7)} required />
          <FieldError state={state} name="period_month" />
        </div>
        <div>
          <label htmlFor="allocated_amount_note" className="label">
            {R.allocated}
          </label>
          <input id="allocated_amount_note" name="allocated_amount_note" inputMode="decimal" className="field" placeholder={R.optional} />
          <FieldError state={state} name="allocated_amount_note" />
        </div>
        <div>
          <label htmlFor="allocated_currency" className="label">
            {R.currency}
          </label>
          <select id="allocated_currency" name="allocated_currency" className="field" defaultValue="">
            <option value="">—</option>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
                {c === defaultCurrency ? R.lineCurrency : ""}
              </option>
            ))}
          </select>
          <FieldError state={state} name="allocated_currency" />
        </div>
      </div>
      <div>
        <label htmlFor="note" className="label">
          {R.note}
        </label>
        <textarea
          id="note"
          name="note"
          rows={3}
          required
          maxLength={4000}
          className="field"
          placeholder={R.notePlaceholder}
        />
        <FieldError state={state} name="note" />
      </div>
      <div>
        <label htmlFor="decision_summary" className="label">
          {R.decision}
        </label>
        <input id="decision_summary" name="decision_summary" maxLength={500} className="field" placeholder={R.decisionPlaceholder} />
      </div>
      <FormMessage state={state} />
      <SubmitButton>{R.save}</SubmitButton>
    </ActionForm>
  );
}
