/**
 * Identité visuelle : le « A » blanc traversé d'une courbe d'or (emblème Aurévia),
 * et le soleil levant gravé sur la ligne d'horizon (signature d'Aurévia Horizon).
 * Composants purement décoratifs : aria-hidden, sans texte traduit.
 */

export function BrandMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <path d="M5 27 L16 5 L27 27" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3.5 21.5 C 10 16.5, 20 15.5, 29.5 19" fill="none" stroke="var(--color-action)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/** Logo complet ; le nom de marque n'est pas traduit. */
export function BrandLogo({ tone = "light" }: { tone?: "light" | "dark" }) {
  const text = tone === "light" ? "text-white" : "text-ink";
  const accent = tone === "light" ? "text-aurore" : "text-violet";
  return (
    <span className={`inline-flex items-center gap-2.5 ${text}`}>
      <BrandMark className="h-7 w-7 shrink-0" />
      <span className="font-display font-extrabold leading-none tracking-tight">
        <span className="block text-[1.15rem] sm:inline sm:text-[1.35rem]">Aurévia</span>{" "}
        <span className={`block text-[0.98rem] sm:inline sm:text-[1.35rem] ${accent}`}>Horizon</span>
      </span>
    </span>
  );
}

/**
 * Soleil levant : un disque d'or posé sur l'horizon, entouré d'arcs concentriques
 * tracés comme la guilloche d'un billet. Les arcs s'estompent en s'éloignant.
 */
export function HorizonSun({ className = "" }: { className?: string }) {
  const cx = 300;
  const cy = 260;
  const arcs = Array.from({ length: 13 }, (_, i) => 52 + i * 17);
  return (
    <svg viewBox="0 0 600 260" className={className} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMax meet">
      <defs>
        <radialGradient id="ah-sun" cx="50%" cy="100%" r="100%">
          <stop offset="0%" stopColor="#fed7aa" />
          <stop offset="55%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#ea580c" />
        </radialGradient>
        <radialGradient id="ah-glow">
          <stop offset="0%" stopColor="#fb923c" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#fb923c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r="255" fill="url(#ah-glow)" />
      {arcs.map((r, i) => (
        <path
          key={r}
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="#fb923c"
          strokeWidth={i % 3 === 0 ? 1.2 : 0.7}
          strokeOpacity={Math.max(0.12, 0.85 - i * 0.06)}
          strokeDasharray={i % 3 === 2 ? "2 5" : undefined}
        />
      ))}
      <path d={`M ${cx - 38} ${cy} A 38 38 0 0 1 ${cx + 38} ${cy} Z`} fill="url(#ah-sun)" />
    </svg>
  );
}
