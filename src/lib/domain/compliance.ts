/**
 * Détection du langage prescriptif (fr, en, es) — miroir de public.contains_prescriptive_language()
 * (migration 007)
 * (la fonction SQL reste l'arbitre au moment de la publication).
 * Ce module sert à afficher l'erreur dès la saisie dans l'admin.
 */
const PATTERNS: RegExp[] = [
  /(à|a) acheter/,
  /(^|[^\p{L}])achetez([^\p{L}]|$)/u,
  /(^|[^\p{L}])vendez([^\p{L}]|$)/u,
  /(^|[^\p{L}])renforcez([^\p{L}]|$)/u,
  /il faut (acheter|vendre|investir|renforcer)/,
  /point d.entr(é|e)e (id(é|e)al|parfait)/,
  /rendements? garantis?/,
  /gains? garantis?/,
  /performances? garanties?/,
  /profits? garantis?/,
  /sans (aucun )?risque/,
  /opportunit(é|e)s? (à|a) saisir/,
  /(ne )?(ratez|manquez) pas/,
  /(à|a) ne pas (rater|manquer)/,
  /recommandation d.achat/,
  /conseil d.achat/,
  /signal d.achat/,
  /meilleur moment pour (acheter|investir)/,
  // anglais
  /strong buy/,
  /buy now/,
  /must buy/,
  /must[- ]have stock/,
  /(^|[^\p{L}])buy (this|these|the dip)([^\p{L}]|$)/u,
  /(^|[^\p{L}])sell now([^\p{L}]|$)/u,
  /you should (buy|sell|invest)/,
  /ideal entry( point)?/,
  /perfect entry( point)?/,
  /guaranteed (return|returns|profit|profits|gain|gains|income|yield)/,
  /(^|[^\p{L}])risk[- ]free([^\p{L}]|$)/u,
  /no risk/,
  /don.t miss( out)?/,
  /opportunity not to (be )?miss/,
  /buy recommendation/,
  /buy signal/,
  /best time to (buy|invest)/,
  // espagnol
  /(^|[^\p{L}])compre(n)?([^\p{L}]|$)/u,
  /(^|[^\p{L}])venda(n)?([^\p{L}]|$)/u,
  /(^|[^\p{L}])comprar ya([^\p{L}]|$)/u,
  /hay que (comprar|vender|invertir)/,
  /punto de entrada (ideal|perfecto)/,
  /(rentabilidad|rendimiento|ganancia|beneficio)(es|s)? garantizad[oa]s?/,
  /sin (ning[uú]n )?riesgo/,
  /oportunidad(es)? (que no (te|se) (puede|puedes) perder|imperdible)/,
  /no (te|se) (lo )?pierda(s|n)?/,
  /recomendaci[oó]n de compra/,
  /se[nñ]al de compra/,
  /consejo de compra/,
  /mejor momento para (comprar|invertir)/,
];

/** Renvoie les expressions interdites trouvées (vide = conforme). */
export function findPrescriptiveTerms(text: string | null | undefined): string[] {
  if (!text) return [];
  const lower = text.toLowerCase();
  const found: string[] = [];
  for (const re of PATTERNS) {
    const m = re.exec(lower);
    if (m) found.push(m[0].trim());
  }
  return found;
}

export function containsPrescriptiveLanguage(text: string | null | undefined): boolean {
  return findPrescriptiveTerms(text).length > 0;
}
