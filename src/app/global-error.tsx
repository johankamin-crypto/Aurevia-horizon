"use client";

/**
 * Dernier filet de sécurité : erreur dans la mise en page racine elle-même.
 * Aucune dépendance (ni traduction, ni styles de l'application) : elle doit s'afficher quoi qu'il arrive.
 */
const TEXT = {
  fr: { title: "Le site rencontre un problème passager", body: "Vos données enregistrées ne sont pas perdues. Réessayez dans un instant.", retry: "Réessayer", home: "Retour à l'accueil" },
  en: { title: "The site is having a temporary problem", body: "Your saved data is safe. Please try again in a moment.", retry: "Try again", home: "Back to home" },
  es: { title: "El sitio tiene un problema pasajero", body: "Sus datos guardados no se pierden. Vuelva a intentarlo en un momento.", retry: "Reintentar", home: "Volver al inicio" },
} as const;

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const lang = typeof navigator !== "undefined" ? navigator.language.slice(0, 2) : "fr";
  const T = lang === "en" || lang === "es" ? TEXT[lang] : TEXT.fr;
  return (
    <html lang={lang === "en" || lang === "es" ? lang : "fr"}>
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#f1f4fa", color: "#0b1830", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ maxWidth: 420, padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 22, margin: "0 0 12px" }}>{T.title}</h1>
          <p style={{ margin: "0 0 20px", color: "#46546b", lineHeight: 1.5 }}>{T.body}</p>
          <button type="button" onClick={() => reset()} style={{ background: "#1a3768", color: "#fff", border: 0, borderRadius: 10, padding: "12px 20px", fontSize: 16, fontWeight: 700, cursor: "pointer" }}>
            {T.retry}
          </button>
          <p style={{ marginTop: 16 }}>
            <a href="/" style={{ color: "#1a3768" }}>{T.home}</a>
          </p>
        </main>
      </body>
    </html>
  );
}
