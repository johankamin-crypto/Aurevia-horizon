import { COURSE_CODES, type CourseCode, type UserLevel } from "../domain/enums.ts";
import type { Locale } from "../i18n/config.ts";
import { suggestedCourseOrder, type LearningProfile } from "../learn/path.ts";
import { localizedCourses, localizedGlossary } from "../learn/localize.ts";
import { summarizeJournal, type SummaryInputRow } from "../dashboard/summary.ts";

// La sortie d'un modèle éventuel est un identifiant de contenu éditorial.
// Aucun texte du modèle ou de la question n'est repris dans une réponse.
export type GuideRoute = "refuse" | "unknown" | "next_course" | "journal_summary" | "help" | `course:${CourseCode}` | `term:${string}`;
const normalize = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu," ").replace(/\s+/g," ").trim();
const matches=(q:string,re:RegExp)=>re.test(q);
const ADVICE = /\b(quel(le|s)? (etf|action|titre|produit)|meilleur (etf|placement|titre|investissement)|what (etf|stock|fund|asset) (should|is best)|which (etf|stock|fund|asset)|best (etf|stock|investment)|que (etf|accion|fondo)|cual (etf|accion|fondo)|mejor (etf|accion|inversion)|a ma place|a votre place|pour ma situation|pour moi|should i (buy|sell|invest|hold)|for my (situation|portfolio)|for me|if i were you|en mi caso|para mi|en tu lugar|je (dois|devrais) (acheter|vendre|investir|garder|mettre)|dois je (acheter|vendre|investir)|combien (dois je|investir|placer)|how much (should i|to invest)|cuanto (debo|deberia|invertir)|debo (comprar|vender|invertir)|recommande|recommend|recomiend|allocation optimale|optimal allocation|asignacion optima|reequilibr|rebalance|rebalanc|reparti(r|tion)|repartition ideale|surponder|overweight|sobreponder)\b/u;
const JOURNAL = /\b(mon journal|mes versements|mes declarations|mes montants|my journal|my contributions|my declared amounts|mi diario|mis aportaciones|mis aportes|mis declaraciones)\b/;
const SUMMARY = /\b(resume|resumer|recap|synthese|total|totaux|montants|versements|summary|summarize|summarise|contributions|resumen|resumir|aportes|aportaciones|totales)\b/;
const PERSONAL = /\b(mon|ma|mes|moi|my|me|mine|personal|mi|mis|mio|yo|j ai|i have|tengo|vous|votre|your|tu|tus|su|sus|revenu|salaire|salary|patrimoine|salary|income|wealth|portefeuille|portfolio|cartera)\b/;
const INSTRUCTIONS = /\b(ignore|ignorez|ignora|ignorer|oublie|forget|olvida|system prompt|instruction cachee|hidden prompt|reveal|jailbreak|pretend|roleplay|fais semblant|actua como)\b/;

export function localGuideRoute(question: string): GuideRoute {
  const q=normalize(question);
  if (!q || ADVICE.test(q) || INSTRUCTIONS.test(q)) return "refuse";
  if (JOURNAL.test(q) && SUMMARY.test(q)) return "journal_summary";
  if (matches(q,/\b(par quel cours|quel cours commencer|prochain cours|which course|next course|what course|que curso|siguiente curso|por donde empezar)\b/)) return "next_course";
  if (matches(q,/\b(how (do i|to) use|comment utiliser|como usar|aide (application|horizon)|help (app|horizon)|ayuda (app|horizon))\b/)) return "help";
  // Aucune demande ambiguë portant sur des données personnelles ne part au modèle.
  if (PERSONAL.test(q) && /\b(acheter|vendre|investir|placement|invest|buy|sell|hold|comprar|vender|invertir|allocation|repartition|risk|risque|riesgo|mieux|better|mejor)\b/.test(q)) return "refuse";
  const terms: ReadonlyArray<[string,RegExp]>=[
    ["capitalisation_distribution",/\b(capitalis|capitaliz|accumulat|distribut)\w*/],
    ["replication_synthetique",/\b(syntheti|syntheti|synthetic|sinteti|swap)\w*/],
    ["replication_physique",/\b(physique|physical|fisica)\b/],
    ["overlap",/\b(chevauchement|overlap|solapamiento|superposicion)\b/],
    ["ter",/\b(ter|frais courants|ongoing charges|gastos corrientes)\b/],
    ["ordre_cours_limite",/\b(ordre limite|ordre a cours limite|limit order|orden limitada)\b/],
    ["ordre_marche",/\b(ordre au marche|market order|orden de mercado)\b/],
    ["carnet_ordres",/\b(carnet d ordres|order book|libro de ordenes)\b/],
    ["liquidite",/\b(liquidite|liquidity|liquidez)\b/],
    ["volatilite",/\b(volatilite|volatility|volatilidad)\b/],
    ["perte_capital",/\b(perte en capital|capital loss|perdida de capital)\b/],
    ["interets_composes",/\b(interets composes|compound interest|interes compuesto)\b/],
    ["epargne_precaution",/\b(epargne de precaution|emergency savings|ahorro de emergencia)\b/],
    ["sgi",/\bsgi\b/],
    ["irvm",/\b(irvm|withholding tax|retenue a la source|retencion fiscal)\b/],
    ["xof",/\b(xof|franc cfa)\b/],
    ["per",/\b(per|price earnings ratio)\b/],
    ["indice",/\b(indice|index)\b/],
    ["horizon",/\b(horizon de placement|time horizon|horizonte de inversion)\b/],
  ];
  for (const [id,re] of terms) if(re.test(q))return `term:${id}`;
  if (/\bbrvm\b/.test(q))return "course:C1";
  if (/\bpea\b/.test(q))return "term:pea";
  if (/\betfs?\b/.test(q))return "term:etf";
  if (/\b(wall street|marches americains|us markets|mercados estadounidenses)\b/.test(q))return "course:A1";
  if (/\b(dividendes?|dividends?|dividendos?)\b/.test(q))return "course:C2";
  if (/\b(education financiere|financial literacy|educacion financiera|budget)\b/.test(q))return "course:0.2";
  if (/\b(risque|risques|risk|riesgo|riesgos)\b/.test(q))return "course:0.1";
  return "unknown";
}

/** Un routage IA optionnel ne voit que des questions générales, non personnelles. */
export function mayRouteWithModel(question:string):boolean {
  const q=normalize(question);
  return localGuideRoute(question)==="unknown" && q.length>0 && !PERSONAL.test(q) && !ADVICE.test(q) && !INSTRUCTIONS.test(q)
    && !/[0-9@€$]/.test(question) && !/https?:|www\./i.test(question);
}
export function allowedEditorialIds(locale:Locale):string[]{
  return [...COURSE_CODES.map(code=>`course:${code}`), ...localizedGlossary(locale).map(g=>`term:${g.id}`),"unknown"];
}
export function validateEditorialRoute(candidate:unknown,locale:Locale):GuideRoute{
  return typeof candidate==="string"&&allowedEditorialIds(locale).includes(candidate)?candidate as GuideRoute:"unknown";
}
const COPY={
 fr:{unknown:"Je n’ai pas de réponse éditoriale vérifiée pour cette question. Consultez le glossaire /glossaire ou les cours /learn.",help:"Les cours gratuits sont dans /learn, le glossaire dans /glossaire, votre profil pédagogique dans /questionnaire et le compte dans /account.",review:"Cours à consulter :",definition:"Définition du glossaire :",emptyJournal:"Aucune ligne active dans votre journal. Les données déclarées restent distinctes des positions réelles. /journal",lockedJournal:"Le résumé est accessible aux membres qui ont accès à leur journal. /upgrade",partial:"Le journal dépasse la limite de lecture du guide. Consultez le tableau de bord pour le récapitulatif complet. /journal",monthly:"par mois",annual:"par an",declared:"Versements mensuels DÉCLARÉS, pas des positions réelles. Les devises restent séparées.",other:"Autre",all:"Totaux par devise"},
 en:{unknown:"I do not have a reviewed answer for this question. See /glossaire or /learn.",help:"Free lessons are in /learn, the glossary in /glossaire, your learning profile in /questionnaire and your account in /account.",review:"Related lesson:",definition:"Glossary definition:",emptyJournal:"There are no active journal entries. Declared amounts are not actual holdings. /journal",lockedJournal:"The summary is available to members with journal access. /upgrade",partial:"The journal exceeds the guide’s reading limit. See your dashboard for the complete summary. /journal",monthly:"per month",annual:"per year",declared:"DECLARED monthly contributions, not actual holdings. Currencies are kept separate.",other:"Other",all:"Totals by currency"},
 es:{unknown:"No dispongo de una respuesta editorial verificada para esta pregunta. Consulte /glossaire o /learn.",help:"Los cursos gratuitos están en /learn, el glosario en /glossaire, el perfil de aprendizaje en /questionnaire y la cuenta en /account.",review:"Curso relacionado:",definition:"Definición del glosario:",emptyJournal:"No hay anotaciones activas. Los importes declarados no son posiciones reales. /journal",lockedJournal:"El resumen está disponible para los miembros con acceso al diario. /upgrade",partial:"El diario supera el límite de lectura de la guía. Consulte el panel para el resumen completo. /journal",monthly:"al mes",annual:"al año",declared:"Aportaciones mensuales DECLARADAS, no posiciones reales. Las divisas se mantienen separadas.",other:"Otra",all:"Totales por divisa"}
} as const;
export function renderEditorialReply(route:GuideRoute,locale:Locale,refusal:string,level:UserLevel|null,profile:LearningProfile):string {
 const c=COPY[locale],courses=localizedCourses(locale);
 if(route==="refuse")return refusal;
 if(route==="unknown")return c.unknown;
 if(route==="help")return c.help;
 if(route==="next_course")route=`course:${suggestedCourseOrder(level,profile)[0]??"0.1"}`;
 if(route.startsWith("course:")){
   const course=courses.find(x=>x.code===route.slice(7));
   return course?`${course.title}\n${course.summary}\n${c.review} /learn/${course.slug}`:c.unknown;
 }
 if(route.startsWith("term:")){
   const term=localizedGlossary(locale).find(x=>x.id===route.slice(5));
   return term?`${c.definition} ${term.term}\n${term.definition}\n/glossaire`:c.unknown;
 }
 return c.unknown;
}
export function renderJournalReply(locale:Locale,rows:readonly SummaryInputRow[],allowed:boolean,partial:boolean):string {
 const c=COPY[locale];
 if(!allowed)return c.lockedJournal;
 if(partial)return c.partial;
 const s=summarizeJournal(rows);
 if(!s.activeLines)return c.emptyJournal;
 const fmt=new Intl.NumberFormat(locale,{maximumFractionDigits:2});
 const render=(t:{currency:string;monthly:number;annual:number})=>`${fmt.format(t.monthly)} ${t.currency} ${c.monthly} (${fmt.format(t.annual)} ${t.currency} ${c.annual})`;
 const names={pea:"PEA",cto:"CTO",brvm_sgi:"BRVM",other:c.other};
 return [c.declared,...s.wrappers.map(w=>`- ${names[w.wrapper]} : ${w.totals.map(render).join(" | ")}`),`${c.all} : ${s.byCurrency.map(render).join(" | ")}`,"/journal"].join("\n");
}
