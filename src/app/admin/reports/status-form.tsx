"use client";

import { useActionState } from "react";
import { updateReportStatus } from "./actions";
import { initialActionState } from "@/lib/actions";
import { LABELS, REPORT_TRANSITIONS, type ReportStatus } from "@/lib/domain/enums";
import { ActionForm, FormMessage, usePending } from "@/components/ui";

const VERBS: Record<ReportStatus, string> = {
  open: "Rouvrir",
  in_review: "Prendre en charge",
  resolved: "Marquer résolu",
  dismissed: "Classer sans suite",
};

function TransitionButton({ target }: { target: ReportStatus }) {
  const pending = usePending();
  return (
    <button
      type="submit"
      name="status"
      value={target}
      disabled={pending}
      className={target === "resolved" ? "btn" : "btn-secondary"}
      title={LABELS.reportStatus[target]}
    >
      {VERBS[target]}
    </button>
  );
}

/** Seules les transitions autorisées sont proposées ; la base les revérifie. */
export function ReportStatusForm({ reportId, current }: { reportId: string; current: ReportStatus }) {
  const [state, formAction] = useActionState(updateReportStatus, initialActionState);
  return (
    <ActionForm action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="report_id" value={reportId} />
      <input name="note" maxLength={500} placeholder="Note interne (auditée)" className="field w-full sm:w-64" />
      {REPORT_TRANSITIONS[current].map((t) => (
        <TransitionButton key={t} target={t} />
      ))}
      <div className="w-full">
        <FormMessage state={state} />
      </div>
    </ActionForm>
  );
}
