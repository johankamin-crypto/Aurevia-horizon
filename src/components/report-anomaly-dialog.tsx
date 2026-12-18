"use client";

import { useRef } from "react";
import { ReportAnomalyForm } from "@/components/report-anomaly-form";
import type { ReportTargetType } from "@/lib/domain/enums";
import { useI18n } from "@/components/i18n-provider";

/** Fenêtre modale native (<dialog>) contenant le formulaire déjà branché sur anomaly_reports. */
export function ReportAnomalyDialog({
  targetType,
  targetId,
  label,
  defaultDescription,
}: {
  targetType: ReportTargetType;
  targetId: string;
  label?: string;
  defaultDescription?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useI18n();
  return (
    <>
      <button type="button" className="btn-secondary text-xs" onClick={() => ref.current?.showModal()}>
        {label ?? t.common.report.open}
      </button>
      <dialog
        ref={ref}
        className="m-auto w-[min(32rem,92vw)] rounded-xl p-0 shadow-xl backdrop:bg-ink/40"
        aria-labelledby="report-title"
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close(); // clic sur le fond
        }}
      >
        <div className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 id="report-title" className="font-semibold">
              {t.common.report.title}
            </h2>
            <button type="button" onClick={() => ref.current?.close()} className="text-slate-500 hover:text-ink" aria-label={t.common.ui.close}>
              ✕
            </button>
          </div>
          <p className="text-xs text-slate-500">{t.common.report.help}</p>
          <ReportAnomalyForm targetType={targetType} targetId={targetId} defaultDescription={defaultDescription} />
        </div>
      </dialog>
    </>
  );
}
