"use client";

import { useActionState } from "react";
import { updateProfileSettings } from "./actions";
import { initialActionState } from "@/lib/actions";
import { CURRENCIES, USER_LEVELS } from "@/lib/domain/enums";
import { useI18n } from "@/components/i18n-provider";
import type { ProfileRow } from "@/lib/db/types";
import { FieldError, FormMessage, SubmitButton, ActionForm } from "@/components/ui";

const COMMON_TIMEZONES = ["Europe/Paris", "Africa/Abidjan", "Africa/Dakar", "Africa/Lagos", "America/New_York", "UTC"];

export function SettingsForm({ profile }: { profile: ProfileRow }) {
  const [state, formAction] = useActionState(updateProfileSettings, initialActionState);
  const { t } = useI18n();
  const S = t.account.settings;
  const zones = COMMON_TIMEZONES.includes(profile.timezone) ? COMMON_TIMEZONES : [profile.timezone, ...COMMON_TIMEZONES];

  return (
    <ActionForm action={formAction} className="space-y-4">
      <div>
        <label htmlFor="display_name" className="label">
          {S.displayName}
        </label>
        <input id="display_name" name="display_name" maxLength={80} className="field" defaultValue={profile.display_name ?? ""} />
        <FieldError state={state} name="display_name" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="self_declared_level" className="label">
            {S.level}
          </label>
          <select id="self_declared_level" name="self_declared_level" className="field" defaultValue={profile.self_declared_level ?? ""}>
            <option value="">—</option>
            {USER_LEVELS.map((l) => (
              <option key={l} value={l}>
                {t.labels.level[l]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="preferred_currency" className="label">
            {S.currency}
          </label>
          <select id="preferred_currency" name="preferred_currency" className="field" defaultValue={profile.preferred_currency}>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="timezone" className="label">
            {S.timezone}
          </label>
          <select id="timezone" name="timezone" className="field" defaultValue={profile.timezone}>
            {zones.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>
          <FieldError state={state} name="timezone" />
        </div>
      </div>
      <FormMessage state={state} />
      <SubmitButton>{S.save}</SubmitButton>
    </ActionForm>
  );
}
