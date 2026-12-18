"use client";

import { useActionState } from "react";
import { submitAnomalyReport } from "@/app/actions/reports";
import { initialActionState } from "@/lib/actions";
import { REPORT_REASONS, type ReportTargetType } from "@/lib/domain/enums";
import { useI18n } from "@/components/i18n-provider";
import { FieldError, FormMessage, SubmitButton, ActionForm } from "@/components/ui";

/** Réutilisable sur les fiches actifs (Brique 2) et les cours (Brique 3). */
export function ReportAnomalyForm({
  targetType,
  targetId,
  defaultDescription,
}: {
  targetType: ReportTargetType;
  targetId: string;
  /** Contexte pré-rempli (ex. « Signalé depuis le vérificateur d'overlap ») */
  defaultDescription?: string;
}) {
  const [state, formAction] = useActionState(submitAnomalyReport, initialActionState);
  const { t } = useI18n();
  if (state.ok) return <FormMessage state={state} />;

  return (
    <ActionForm action={formAction} className="space-y-3">
      <input type="hidden" name="target_type" value={targetType} />
      <input type="hidden" name="target_id" value={targetId} />
      <div>
        <label htmlFor={`reason-${targetId}`} className="label">
          {t.common.report.reason}
        </label>
        <select id={`reason-${targetId}`} name="reason" className="field" defaultValue="data_error">
          {REPORT_REASONS.map((r) => (
            <option key={r} value={r}>
              {t.labels.reportReason[r]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`description-${targetId}`} className="label">
          {t.common.report.details}
        </label>
        <textarea id={`description-${targetId}`} name="description" rows={3} maxLength={2000} className="field" defaultValue={defaultDescription} placeholder={t.common.report.placeholder} />
        <FieldError state={state} name="description" />
      </div>
      <FormMessage state={state} />
      <SubmitButton variant="secondary" pendingLabel={t.common.ui.sending}>
        {t.common.report.submit}
      </SubmitButton>
    </ActionForm>
  );
}
