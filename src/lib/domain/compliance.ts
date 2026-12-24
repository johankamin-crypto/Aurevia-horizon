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

/**
 * Appréciations et consignes sur la RÉPARTITION du membre (fr, en, es), propres aux réponses
 * du guide sur son journal. Liste distincte : elle ne s'applique pas aux fiches publiées
 * (la fonction SQL de publication reste inchangée).
 */
const PORTFOLIO_PATTERNS: RegExp[] = [
  // français
  /r(é|e)(é|e)quilibr(ez|er (votre|vos|ce|cette|la|le|les|l.)|age de (votre|vos))/,
  /(sur|sous)[- ]?pond(é|e)r/,
  /all(é|e)g(ez|er) (votre|vos|ce|cette|la|le|les|l.)/,
  /renforcer (votre|vos|ce|cette|la|le|les|l.)/,
  /trop concentr(é|e)/,
  /(bien|mal|peu|insuffisamment|pas assez|trop peu) diversifi/,
  /vous devriez (acheter|vendre|investir|augmenter|r(é|e)duire|diminuer|ajouter|arbitrer|r(é|e)(é|e)quilibrer|conserver|garder|renforcer|all(é|e)ger|privil(é|e)gier)/,
  /je vous (conseille|recommande|sugg(è|e)re) d(e |.)(acheter|vendre|investir|augmenter|r(é|e)duire|diminuer|ajouter|arbitrer|r(é|e)(é|e)quilibrer|conserver|garder|renforcer|all(é|e)ger|privil(é|e)gier)/,
  /(augmentez|diminuez|r(é|e)duisez) (votre|vos|la|le) (part|exposition|poids|versement|allocation)/,
  /votre (portefeuille|journal|r(é|e)partition|allocation) (est|semble|para(î|i)t) (bien|mal|trop|peu|assez|(dé|de)s?(é|e)quilibr|(é|e)quilibr|risqu|prudent|agressif|coh(é|e)rent|incoh(é|e)rent)/,
  // anglais
  /rebalanc(e|ing) (your|this)/,
  /(over|under)[- ]?weight/,
  /(reduce|increase|lower|raise) your (exposure|allocation|weighting|position)/,
  /too concentrated/,
  /(well|poorly|not|under|insufficiently) diversified/,
  /you should (buy|sell|invest|increase|reduce|add|move|switch|rebalance|hold|keep|trim)/,
  /i (recommend|suggest|advise) (you )?(buy|sell|invest|increase|reduce|add|move|switch|rebalance|hold|keep|trim)/,
  /your (portfolio|journal|allocation) (is|looks|seems) (well|too|poorly|balanced|unbalanced|imbalanced|risky|safe|aggressive|conservative)/,
  // espagnol
  /reequilibr(e|ar|ando) (su|sus|esta|este)/,
  /(sobre|infra)ponder/,
  /demasiado concentrad/,
  /(bien|mal|poco|insuficientemente) diversificad/,
  /deber(í|i)a(s)? (comprar|vender|invertir|aumentar|reducir|a(ñ|n)adir|mantener|reequilibrar)/,
  /le (recomiendo|aconsejo|sugiero) (comprar|vender|invertir|aumentar|reducir|a(ñ|n)adir|mantener|reequilibrar)/,
  /(reduzca|aumente|disminuya) su (exposici(ó|o)n|asignaci(ó|o)n|peso|posici(ó|o)n)/,
  /su (cartera|diario|asignaci(ó|o)n) (es|est(á|a)|parece) (bien|mal|demasiado|equilibrad|desequilibrad|arriesgad|prudente|agresiv)/,
];

/** Appréciations ou consignes de répartition trouvées (vide = conforme). */
export function findPortfolioAdviceTerms(text: string | null | undefined): string[] {
  if (!text) return [];
  const lower = text.toLowerCase();
  const found: string[] = [];
  for (const re of PORTFOLIO_PATTERNS) {
    const m = re.exec(lower);
    if (m) found.push(m[0].trim());
  }
  return found;
}
