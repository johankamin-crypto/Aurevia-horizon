"use client";

/**
 * Case « Afficher le mot de passe » placée sous un champ de mot de passe.
 * Elle ne porte pas de `name` : sa valeur n'est jamais envoyée avec le formulaire.
 */
export function ShowPasswordToggle({
  id,
  checked,
  onChange,
  label,
}: {
  id: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <label htmlFor={id} className="mt-2 flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-ink-soft">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5" />
      {label}
    </label>
  );
}
