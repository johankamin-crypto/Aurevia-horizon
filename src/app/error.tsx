"use client";

import { useEffect } from "react";
import { useI18n } from "@/components/i18n-provider";

const TEXT = {
  fr: { title: "Un souci d'affichage est survenu", body: "Votre travail enregistré n'est pas perdu. Réessayez : la page va se recharger.", retry: "Réessayer", home: "Retour à l'accueil" },
  en: { title: "Something went wrong while displaying this page", body: "Anything already saved is safe. Try again: the page will reload.", retry: "Try again", home: "Back to home" },
  es: { title: "Se ha producido un problema de visualización", body: "Lo que ya se ha guardado no se pierde. Vuelva a intentarlo: la página se recargará.", retry: "Reintentar", home: "Volver al inicio" },
} as const;

/** Filet de sécurité pour les erreurs d'affichage côté navigateur (au lieu de la page d'erreur brute). */
export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { locale } = useI18n();
  const T = TEXT[locale] ?? TEXT.fr;

  useEffect(() => {
    console.error(error.digest ?? error.name);
  }, [error]);

  return (
    <div className="card mx-auto max-w-lg space-y-3 text-center">
      <h1 className="text-xl font-semibold">{T.title}</h1>
      <p className="text-sm text-ink-soft">{T.body}</p>
      <button type="button" className="btn" onClick={() => reset()}>
        {T.retry}
      </button>
      <p>
        <a href="/" className="text-sm font-semibold text-bleu underline">
          {T.home}
        </a>
      </p>
    </div>
  );
}
