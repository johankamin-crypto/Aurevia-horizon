"use client";

import { useState } from "react";
import { useI18n } from "@/components/i18n-provider";

export function CopyIsinButton({ isin }: { isin: string }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const { t } = useI18n();
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        className="btn-secondary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(isin);
            setState("copied");
            setTimeout(() => setState("idle"), 2000);
          } catch {
            setState("manual"); // presse-papiers indisponible (HTTP, navigateur restrictif)
          }
        }}
      >
        {state === "copied" ? t.assets.detail.isinCopied : t.assets.detail.copyIsin}
      </button>
      {state === "manual" && (
        <input readOnly value={isin} className="field w-40 font-mono text-xs" onFocus={(e) => e.currentTarget.select()} autoFocus aria-label={t.assets.detail.isinToCopy} />
      )}
    </span>
  );
}
