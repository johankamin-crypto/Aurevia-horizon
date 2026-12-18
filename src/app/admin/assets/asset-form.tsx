"use client";

import { useActionState } from "react";
import { FieldError, FormMessage, SubmitButton, ActionForm } from "@/components/ui";
import { initialActionState, type ActionState } from "@/lib/actions";
import {
  ASSET_CLASSES,
  CURRENCIES,
  DATA_STATUSES,
  DISTRIBUTION_POLICIES,
  HORIZONS,
  LABELS,
  LIFECYCLE_STATUSES,
  LIQUIDITY_TIERS,
  MARKETS,
  REPLICATION_TYPES,
} from "@/lib/domain/enums";

type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export interface AssetFormDefaults {
  name?: string;
  isin?: string | null;
  ticker?: string | null;
  asset_class?: string;
  market?: string;
  currency?: string;
  pea_eligible?: boolean;
  is_demo?: boolean;
  lifecycle_status?: string;
  liquidity_tier?: string | null;
  source_url?: string | null;
  data_as_of?: string | null;
  analysis_horizons?: string[];
  ter_pct?: string;
  replication_type?: string | null;
  distribution_policy?: string | null;
  dividend_yield_gross_pct?: string;
  dividend_yield_net_est_pct?: string;
  withholding_tax_note?: string | null;
  thesis_summary?: string | null;
  invalidation_rule?: string | null;
  invalidation_status?: string;
  last_price?: string;
  last_price_as_of?: string | null;
  top_holdings_as_of?: string | null;
  risks_lines?: string;
  metrics_lines?: string;
  holdings_lines?: string;
  overlap_lines?: string;
}

function Field({ label, name, state, children, hint }: { label: string; name: string; state: ActionState; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label htmlFor={name} className="label">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      <FieldError state={state} name={name} />
    </div>
  );
}

function Options({ values, labels, empty }: { values: readonly string[]; labels?: Record<string, string>; empty?: boolean }) {
  return (
    <>
      {empty && <option value="">—</option>}
      {values.map((v) => (
        <option key={v} value={v}>
          {labels?.[v] ?? v}
        </option>
      ))}
    </>
  );
}

export function AssetForm({ action, defaults = {}, submitLabel }: { action: Action; defaults?: AssetFormDefaults; submitLabel: string }) {
  const [state, formAction] = useActionState(action, initialActionState);
  const d = defaults;

  return (
    <ActionForm action={formAction} className="space-y-8">
      <fieldset className="space-y-4">
        <legend className="mb-2 font-semibold">Identité et synthèse (niveau 1)</legend>
        <Field label="Nom" name="name" state={state}>
          <input id="name" name="name" required maxLength={200} className="field" defaultValue={d.name ?? ""} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="ISIN" name="isin" state={state} hint="Clé de contrôle vérifiée">
            <input id="isin" name="isin" maxLength={12} className="field font-mono uppercase" defaultValue={d.isin ?? ""} />
          </Field>
          <Field label="Ticker" name="ticker" state={state}>
            <input id="ticker" name="ticker" maxLength={20} className="field font-mono uppercase" defaultValue={d.ticker ?? ""} />
          </Field>
          <Field label="Devise" name="currency" state={state}>
            <select id="currency" name="currency" className="field" defaultValue={d.currency ?? "EUR"}>
              <Options values={CURRENCIES} />
            </select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Classe d'actif" name="asset_class" state={state}>
            <select id="asset_class" name="asset_class" className="field" defaultValue={d.asset_class ?? "equity"}>
              <Options values={ASSET_CLASSES} labels={LABELS.assetClass} />
            </select>
          </Field>
          <Field label="Marché" name="market" state={state}>
            <select id="market" name="market" className="field" defaultValue={d.market ?? "EU"}>
              <Options values={MARKETS} labels={LABELS.market} />
            </select>
          </Field>
          <Field label="Statut de cotation" name="lifecycle_status" state={state}>
            <select id="lifecycle_status" name="lifecycle_status" className="field" defaultValue={d.lifecycle_status ?? "active"}>
              <Options values={LIFECYCLE_STATUSES} labels={LABELS.lifecycle} />
            </select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Liquidité" name="liquidity_tier" state={state} hint="Requise pour publier">
            <select id="liquidity_tier" name="liquidity_tier" className="field" defaultValue={d.liquidity_tier ?? ""}>
              <Options values={LIQUIDITY_TIERS} labels={LABELS.liquidity} empty />
            </select>
          </Field>
          <Field label="Date de fraîcheur" name="data_as_of" state={state} hint="Requise pour publier">
            <input id="data_as_of" name="data_as_of" type="date" className="field" defaultValue={d.data_as_of ?? ""} />
          </Field>
          <Field label="Source officielle (https)" name="source_url" state={state} hint="Requise pour publier">
            <input id="source_url" name="source_url" type="url" maxLength={500} className="field" defaultValue={d.source_url ?? ""} placeholder="https://" />
          </Field>
        </div>
        <div className="flex flex-wrap gap-6 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="pea_eligible" defaultChecked={d.pea_eligible} className="h-4 w-4" /> Éligible PEA
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="is_demo" defaultChecked={d.is_demo} className="h-4 w-4" /> Donnée de démonstration
          </label>
          <span className="flex flex-wrap items-center gap-3">
            Horizons d&apos;analyse :
            {HORIZONS.map((h) => (
              <label key={h} className="flex items-center gap-1">
                <input type="checkbox" name="analysis_horizons" value={h} defaultChecked={d.analysis_horizons?.includes(h)} className="h-4 w-4" />
                {LABELS.horizon[h]}
              </label>
            ))}
          </span>
        </div>
        <FieldError state={state} name="pea_eligible" />
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 font-semibold">Dossier ETF</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="TER (%)" name="ter_pct" state={state}>
            <input id="ter_pct" name="ter_pct" inputMode="decimal" className="field" defaultValue={d.ter_pct ?? ""} />
          </Field>
          <Field label="Réplication" name="replication_type" state={state}>
            <select id="replication_type" name="replication_type" className="field" defaultValue={d.replication_type ?? ""}>
              <Options values={REPLICATION_TYPES} labels={LABELS.replication} empty />
            </select>
          </Field>
          <Field label="Distribution" name="distribution_policy" state={state}>
            <select id="distribution_policy" name="distribution_policy" className="field" defaultValue={d.distribution_policy ?? ""}>
              <Options values={DISTRIBUTION_POLICIES} labels={LABELS.distribution} empty />
            </select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Field label="Top positions" name="holdings_lines" state={state} hint="Une par ligne : Nom | poids % | ISIN (facultatif, rapprochement exact pour l'overlap). Composition complète = 100 %.">
              <textarea id="holdings_lines" name="holdings_lines" rows={6} className="field font-mono text-xs" defaultValue={d.holdings_lines ?? ""} />
            </Field>
          </div>
          <Field label="Positions au" name="top_holdings_as_of" state={state}>
            <input id="top_holdings_as_of" name="top_holdings_as_of" type="date" className="field" defaultValue={d.top_holdings_as_of ?? ""} />
          </Field>
        </div>
        <Field label="Repères d'overlap" name="overlap_lines" state={state} hint="Une par ligne : Indice | % | AAAA-MM-JJ (date obligatoire)">
          <textarea id="overlap_lines" name="overlap_lines" rows={3} className="field font-mono text-xs" defaultValue={d.overlap_lines ?? ""} />
        </Field>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 font-semibold">Dossier action / projet coté / BRVM</legend>
        <Field label="Thèse factuelle" name="thesis_summary" state={state} hint="Faits vérifiables, sans injonction ni promesse">
          <textarea id="thesis_summary" name="thesis_summary" rows={4} maxLength={4000} className="field" defaultValue={d.thesis_summary ?? ""} />
        </Field>
        <Field label="Métriques clés" name="metrics_lines" state={state} hint="Une par ligne : Libellé | valeur | unité | verified/estimated/pending | AAAA-MM-JJ">
          <textarea id="metrics_lines" name="metrics_lines" rows={4} className="field font-mono text-xs" defaultValue={d.metrics_lines ?? ""} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Field label="Condition d'invalidation chiffrée" name="invalidation_rule" state={state}>
              <input id="invalidation_rule" name="invalidation_rule" maxLength={1000} className="field" defaultValue={d.invalidation_rule ?? ""} />
            </Field>
          </div>
          <Field label="Statut de la condition" name="invalidation_status" state={state}>
            <select id="invalidation_status" name="invalidation_status" className="field" defaultValue={d.invalidation_status ?? "pending"}>
              <Options values={DATA_STATUSES} labels={LABELS.dataStatus} />
            </select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="Cours" name="last_price" state={state}>
            <input id="last_price" name="last_price" inputMode="decimal" className="field" defaultValue={d.last_price ?? ""} />
          </Field>
          <Field label="Cours au" name="last_price_as_of" state={state}>
            <input id="last_price_as_of" name="last_price_as_of" type="date" className="field" defaultValue={d.last_price_as_of ?? ""} />
          </Field>
          <Field label="Dividende brut (%)" name="dividend_yield_gross_pct" state={state}>
            <input id="dividend_yield_gross_pct" name="dividend_yield_gross_pct" inputMode="decimal" className="field" defaultValue={d.dividend_yield_gross_pct ?? ""} />
          </Field>
          <Field label="Net estimé (%)" name="dividend_yield_net_est_pct" state={state}>
            <input id="dividend_yield_net_est_pct" name="dividend_yield_net_est_pct" inputMode="decimal" className="field" defaultValue={d.dividend_yield_net_est_pct ?? ""} />
          </Field>
        </div>
        <Field label="Note fiscale (IRVM / retenue à la source)" name="withholding_tax_note" state={state}>
          <input id="withholding_tax_note" name="withholding_tax_note" maxLength={1000} className="field" defaultValue={d.withholding_tax_note ?? ""} />
        </Field>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 font-semibold">Risques concrets (tous types)</legend>
        <Field label="Risques" name="risks_lines" state={state} hint="Au moins un pour publier. Une par ligne : Titre | détail">
          <textarea id="risks_lines" name="risks_lines" rows={4} className="field font-mono text-xs" defaultValue={d.risks_lines ?? ""} />
        </Field>
      </fieldset>

      <FormMessage state={state} />
      <SubmitButton>{submitLabel}</SubmitButton>
    </ActionForm>
  );
}
