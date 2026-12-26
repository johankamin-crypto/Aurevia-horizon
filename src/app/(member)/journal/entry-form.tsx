"use client";

import { useActionState, useMemo, useState, useTransition } from "react";
import { FieldError, FormMessage, SubmitButton, ActionForm } from "@/components/ui";
import { initialActionState, type ActionState } from "@/lib/actions";
import { ACCOUNT_WRAPPERS, ALERT_MODES, CURRENCIES, HORIZONS, type Currency } from "@/lib/domain/enums";
import { useI18n } from "@/components/i18n-provider";
import { fmt } from "@/lib/i18n/config";
import Link from "next/link";
import { searchJournalOptions } from "./actions";
import type { AssetOptionRow, JournalEntryRow } from "@/lib/db/types";

type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function JournalEntryForm({
  action,
  assets,
  entry,
  defaultAssetId,
  timezone,
  submitLabel,
}: {
  action: Action;
  assets: AssetOptionRow[];
  entry?: JournalEntryRow;
  /** Pré-remplissage depuis une fiche (« Ajouter à mon Journal ») */
  defaultAssetId?: string;
  timezone: string;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initialActionState);
  const { t } = useI18n();
  const F = t.journal.form;
  const prefill = entry ? undefined : assets.find((a) => a.id === defaultAssetId);
  const [assetId, setAssetId] = useState(entry?.asset_id ?? prefill?.id ?? "");
  const [wrapper, setWrapper] = useState<string>(
    entry?.account_wrapper ?? (prefill?.market === "BRVM" ? "brvm_sgi" : prefill?.pea_eligible ? "pea" : "cto"),
  );
  const [currency, setCurrency] = useState<Currency>(entry?.monthly_currency ?? prefill?.currency ?? "EUR");

  const [options, setOptions] = useState(assets);
  const [searchText, setSearchText] = useState("");
  const [resultCount, setResultCount] = useState<number | null>(null);
  const [searchFailed, setSearchFailed] = useState(false);
  const [searchPending, startSearch] = useTransition();
  const selected = useMemo(() => options.find((a) => a.id === assetId), [options, assetId]);
  const search = () => {
    startSearch(async () => {
      const result = await searchJournalOptions(searchText, assetId);
      setSearchFailed(!result.ok);
      if (result.ok) {
        const previous = selected && !result.items.some((a) => a.id === selected.id) ? [selected] : [];
        setOptions([...previous, ...result.items]);
        setResultCount(result.total);
      }
    });
  };
  const peaBlocked = wrapper === "pea" && selected !== undefined && !selected.pea_eligible;

  return (
    <ActionForm action={formAction} className="space-y-5" noValidate>
      <div className="space-y-2">
        <label htmlFor="journal-asset-search" className="label">{t.reference.searchJournal}</label>
        <div className="flex flex-wrap gap-2">
          <input id="journal-asset-search" type="search" className="field flex-1" maxLength={80}
            value={searchText} onChange={(e) => setSearchText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (!searchPending) search(); } }} />
          <button type="button" className="btn-secondary" disabled={searchPending} onClick={search}>{t.reference.submit}</button>
        </div>
        {searchFailed && <p role="alert" className="text-sm text-amber-800">{t.reference.addError}</p>}
        {resultCount !== null && <p role="status" className="text-sm text-slate-500">{fmt(t.reference.searchResults, { n: resultCount })}</p>}
        <p className="text-xs text-slate-500">{t.reference.searchJournalHint} <Link href="/assets/etf" className="underline">{t.reference.catalogLink}</Link></p>
      </div>
      <div>
        <label htmlFor="asset_id" className="label">
          {F.asset}
        </label>
        <select
          id="asset_id"
          name="asset_id"
          className="field"
          required
          value={assetId}
          onChange={(e) => {
            if (searchPending) return;
            setAssetId(e.target.value);
            const a = options.find((x) => x.id === e.target.value);
            if (a) {
              setCurrency(a.currency);
              if (a.market === "BRVM") setWrapper("brvm_sgi");
            }
          }}
        >
          <option value="">{F.choose}</option>
          {options.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
              {a.ticker ? ` (${a.ticker})` : ""} · {a.market}
              {a.pea_eligible ? ` · ${F.peaEligible}` : ""}
            </option>
          ))}
        </select>
        <FieldError state={state} name="asset_id" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="account_wrapper" className="label">
            {F.wrapper}
          </label>
          <select
            id="account_wrapper"
            name="account_wrapper"
            className="field"
            value={wrapper}
            onChange={(e) => {
              setWrapper(e.target.value);
              if (e.target.value === "pea") setCurrency("EUR");
            }}
          >
            {ACCOUNT_WRAPPERS.map((w) => (
              <option key={w} value={w}>
                {t.labels.wrapper[w]}
              </option>
            ))}
          </select>
          {peaBlocked && <p className="mt-1 text-xs text-amber-700">{F.peaBlocked}</p>}
          <FieldError state={state} name="account_wrapper" />
        </div>
        <div>
          <label htmlFor="horizon" className="label">
            {F.horizon}
          </label>
          <select id="horizon" name="horizon" className="field" defaultValue={entry?.horizon ?? "long"}>
            {HORIZONS.map((h) => (
              <option key={h} value={h}>
                {t.labels.horizon[h]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="monthly_amount" className="label">
            {F.amount}
          </label>
          <input
            id="monthly_amount"
            name="monthly_amount"
            inputMode="decimal"
            className="field"
            required
            placeholder={currency === "XOF" ? "50 000" : "150,00"}
            defaultValue={entry ? String(entry.monthly_amount).replace(".", ",") : ""}
            aria-describedby="monthly_amount-help monthly_amount-error"
          />
          <p id="monthly_amount-help" className="mt-1 text-xs text-slate-500">
            {F.amountHelp}
          </p>
          <FieldError state={state} name="monthly_amount" />
        </div>
        <div>
          <label htmlFor="monthly_currency" className="label">
            {F.currency}
          </label>
          <select
            id="monthly_currency"
            name="monthly_currency"
            className="field"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as Currency)}
            disabled={wrapper === "pea"}
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {/* Un select désactivé n'est pas envoyé : on transmet la valeur imposée */}
          {wrapper === "pea" && <input type="hidden" name="monthly_currency" value="EUR" />}
          <FieldError state={state} name="monthly_currency" />
        </div>
        <div>
          <label htmlFor="investment_day_of_month" className="label">
            {F.day}
          </label>
          <input
            id="investment_day_of_month"
            name="investment_day_of_month"
            type="number"
            min={1}
            max={28}
            step={1}
            required
            className="field"
            defaultValue={entry?.investment_day_of_month ?? 5}
          />
          <p className="mt-1 text-xs text-slate-500">{fmt(F.timezone, { tz: timezone })}</p>
          <FieldError state={state} name="investment_day_of_month" />
        </div>
      </div>

      <div>
        <label htmlFor="personal_thesis" className="label">
          {F.thesis}
        </label>
        <textarea
          id="personal_thesis"
          name="personal_thesis"
          rows={3}
          maxLength={2000}
          className="field"
          placeholder={F.thesisPlaceholder}
          defaultValue={entry?.personal_thesis ?? ""}
        />
        <FieldError state={state} name="personal_thesis" />
      </div>

      <div>
        <label htmlFor="personal_review_trigger" className="label">
          {F.trigger}
        </label>
        <textarea
          id="personal_review_trigger"
          name="personal_review_trigger"
          rows={2}
          maxLength={1000}
          className="field"
          placeholder={F.triggerPlaceholder}
          defaultValue={entry?.personal_review_trigger ?? ""}
        />
        <FieldError state={state} name="personal_review_trigger" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="alert_mode" className="label">
            {F.alertMode}
          </label>
          <select id="alert_mode" name="alert_mode" className="field" defaultValue={entry?.alert_mode ?? "monthly_digest"}>
            {ALERT_MODES.map((m) => (
              <option key={m} value={m}>
                {t.labels.alertMode[m]}
              </option>
            ))}
          </select>
        </div>
        {entry && (
          <label className="mt-6 flex items-center gap-2 text-sm">
            <input type="checkbox" name="is_active" defaultChecked={entry.is_active} className="h-4 w-4" />
            {F.active}
          </label>
        )}
      </div>

      <FormMessage state={state} />
      <SubmitButton>{submitLabel}</SubmitButton>
    </ActionForm>
  );
}
