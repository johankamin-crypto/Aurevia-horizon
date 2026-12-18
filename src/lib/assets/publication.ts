/** Codes renvoyés par public.asset_publication_errors() -> libellés lisibles. */
export const PUBLICATION_CHECKS: ReadonlyArray<{ code: string; label: string }> = [
  { code: "source_url", label: "Source officielle en https valide" },
  { code: "data_as_of", label: "Date de fraîcheur (data_as_of) renseignée" },
  { code: "data_as_of_future", label: "Date de fraîcheur non future" },
  { code: "liquidity_tier", label: "Niveau de liquidité renseigné" },
  { code: "risks_json", label: "Au moins un risque concret" },
  { code: "prescriptive_language", label: "Aucun terme injonctif ou promesse de gain" },
];

export function publicationErrorLabels(codes: readonly string[]): string[] {
  return codes.map((c) => PUBLICATION_CHECKS.find((p) => p.code === c)?.label ?? c);
}

/** Extrait les codes d'un message « AUREVIA_PUBLISH_BLOCKED:a,b,c ». */
export function parsePublishBlocked(message: string | undefined): string[] | null {
  const m = /AUREVIA_PUBLISH_BLOCKED:([a-z_,]+)/.exec(message ?? "");
  return m?.[1] ? m[1].split(",").filter(Boolean) : null;
}

/** Validation de la clé de contrôle d'un ISIN (algorithme de Luhn sur la forme numérique). */
export function isValidIsin(isin: string): boolean {
  if (!/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(isin)) return false;
  const digits = isin
    .split("")
    .map((ch) => (/[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch))
    .join("");
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = Number(digits[i]);
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return sum % 10 === 0;
}
