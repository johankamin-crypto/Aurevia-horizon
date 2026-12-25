"use server";

import { getLocale } from "@/lib/i18n/server";
import { formToObject } from "@/lib/actions";
import { parseWithdrawal, COPY, type WithdrawalReceipt } from "@/lib/withdrawal/model";
import { registerWithdrawal } from "@/lib/withdrawal/server";

export interface WithdrawalState {
  message?: string;
  receipt?: WithdrawalReceipt;
  emailed?: boolean;
}

export async function submitWithdrawal(_previous: WithdrawalState, formData: FormData): Promise<WithdrawalState> {
  const locale = await getLocale();
  const c = COPY[locale];
  const input = formToObject(formData);
  const parsed = parseWithdrawal(input);
  if (!parsed || input.confirm !== "yes") return { message:c.invalid };
  try {
    const r = await registerWithdrawal(parsed, locale);
    if (!r.ok) return { message:r.reason === "limited" ? c.limit : r.reason === "disabled" ? c.unavailable : c.failure };
    return { message:r.emailed ? c.sent : c.pending, receipt:r.receipt, emailed:r.emailed };
  } catch {
    // This declaration might have reached the DB; retry with the same request ID.
    // Never claim success on an unknown response; the user may use email immediately.
    return { message:c.failure };
  }
}
