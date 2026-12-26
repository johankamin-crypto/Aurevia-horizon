/** Parcours public de découverte, sans compte ni recommandation personnelle.
 * Identifiants de cours et termes uniques communs aux trois langues.
 */
import type { Locale } from "../i18n/config.ts";
import type { GlossaryId } from "./glossary.data.ts";

const STEPS = [
  { id: "budget", lessons: ["0-2"], terms: ["epargne_precaution", "interets_composes", "horizon"] },
  { id: "risks", lessons: ["0-1"], terms: ["perte_capital", "volatilite", "liquidite", "trading"] },
  { id: "instruments", lessons: ["b1", "b2"], terms: ["action", "obligation", "etf", "indice", "pea", "cto", "ter"] },
  { id: "markets", lessons: ["a1", "a2", "c1", "c2"], terms: ["xof", "sgi", "per", "reglement_t2"] },
  { id: "follow", lessons: [], terms: ["cours", "dividende", "performance", "overlap"] },
] as const satisfies readonly { id: string; lessons: readonly string[]; terms: readonly GlossaryId[] }[];

type StepId = (typeof STEPS)[number]["id"];
type BeginnerCopy = {
  title: string; intro: string; shortLink: string; cta: string; termsLabel: string; courseLabel: string;
  exampleTitle: string; example: string; distinctionTitle: string; distinction: string; sourcesTitle: string;
  marketTitle: string; market: string; notice: string; fullGlossary: string;
  steps: Record<StepId, { title: string; text: string }>;
};

const COPY: Record<Locale, BeginnerCopy> = {
  fr: {
    title: "Débuter en toute simplicité",
    intro: "Les connaissances essentielles pour comprendre l'argent, les marchés et les risques, dans un ordre clair. Aucun achat ni abonnement nécessaire pour lire ce guide.",
    shortLink: "Découvrir le guide débutant",
    cta: "Continuer avec les 8 cours gratuits",
    termsLabel: "Les mots à connaître",
    courseLabel: "Les cours gratuits correspondants",
    exampleTitle: "Exemple fictif : que signifie une performance ?",
    example: "Dix actions achetées 10 € coûtent 100 € hors frais. Si une action cote ensuite 9 €, les titres valent 90 € ; si 5 € de dividendes ont été réellement reçus, la perte économique est de 5 € avant frais et impôts, soit −5 %. Sans vente, la baisse du cours reste latente. Le prix, les quantités, les frais, les dividendes encaissés et la date de valorisation comptent ; un versement prévu ne prouve pas qu'un achat a eu lieu.",
    distinctionTitle: "Investir et faire du trading : la différence",
    distinction: "Investir désigne généralement le fait de détenir des placements en vue d'un objectif à moyen ou long terme. Le trading repose souvent sur des achats et ventes plus fréquents pour tenter de profiter des variations de prix. Ces deux pratiques exposent à des pertes ; ni un horizon long, ni la rapidité, ni un graphique ne garantissent un gain. Horizon sert à apprendre, documenter et suivre ses propres décisions, jamais à générer des signaux ou passer des ordres.",
    sourcesTitle: "Sources d'information officielles",
    marketTitle: "Un cours de bourse n'est pas forcément instantané",
    market: "Une cotation peut être en temps réel, différée (publiée avec retard) ou être le dernier prix de clôture. La source et l'heure permettent de savoir de quoi il s'agit. Une donnée absente n'est pas un zéro. Le prix affiché n'est pas une garantie du prix d'un achat ou d'une vente. Les montants en EUR, USD et XOF sont toujours présentés séparément.",
    notice: "Guide pédagogique général ; aucune recommandation sur un titre, un montant ou une allocation. Les exemples sont fictifs et ne préjugent pas des résultats futurs.",
    fullGlossary: "Voir tout le glossaire",
    steps: {
      budget: { title: "Comprendre son budget", text: "Une entrée d'argent, une dépense et une réserve disponible ne jouent pas le même rôle. L'horizon aide à distinguer l'argent nécessaire prochainement de celui que l'on peut laisser investi." },
      risks: { title: "Comprendre le risque", text: "Un placement peut perdre de la valeur. La volatilité décrit les variations, tandis que la liquidité indique la facilité de revente. Un horizon long n'empêche pas une perte définitive." },
      instruments: { title: "Comprendre ce que l'on détient", text: "Une action représente une part d'une entreprise, une obligation une créance et un ETF un fonds coté. Le PEA ou le CTO sont des comptes, et non des placements en eux-mêmes." },
      markets: { title: "Comprendre les marchés", text: "Europe, États-Unis et BRVM ont leurs règles, horaires, devises et sources d'information. Une même entreprise peut avoir plusieurs cotations ; un document officiel est différent d'une opinion." },
      follow: { title: "Suivre et relire ses décisions", text: "Le journal garde les décisions écrites et les dates. La valorisation repose sur les quantités réellement détenues et leur dernier cours disponible. Les chevauchements entre fonds peuvent révéler une concentration ; ils ne signifient pas nécessairement une erreur." },
    },
  },
  en: {
    title: "Getting started, simply",
    intro: "The essentials for understanding money, markets and risk in a clear order. No purchase or subscription is needed to read this guide.",
    shortLink: "Explore the beginner guide",
    cta: "Continue with the 8 free courses",
    termsLabel: "Words to know",
    courseLabel: "Related free courses",
    exampleTitle: "Fictional example: what does performance mean?",
    example: "Ten shares bought for €10 cost €100 before fees. If each share is then quoted at €9, the shares are worth €90; if €5 of dividends was actually received, the economic loss is €5 before fees and tax, or −5%. Until a sale, the price decline remains unrealised. Price, quantity, fees, dividends received and the valuation date matter; a planned contribution is not proof of a purchase.",
    distinctionTitle: "Investing and trading: the difference",
    distinction: "Investing generally means holding assets for a medium- or long-term goal. Trading often involves buying and selling more frequently to try to benefit from price changes. Both involve the risk of loss; neither a long horizon, speed nor a chart guarantees gains. Horizon is for learning, documenting and tracking your own decisions, not for generating signals or placing orders.",
    sourcesTitle: "Official information sources",
    marketTitle: "A market quote is not necessarily instant",
    market: "A quote can be real-time, delayed (published with a lag), or the last closing price. Its source and timestamp explain which it is. Missing data does not mean zero. The displayed price is no guarantee of the price of a purchase or sale. Amounts in EUR, USD and XOF are always shown separately.",
    notice: "General educational guide; no recommendation about a security, amount or allocation. Examples are fictional and do not predict future results.",
    fullGlossary: "See the full glossary",
    steps: {
      budget: { title: "Understand your budget", text: "Income, spending and available savings serve different purposes. Your time horizon helps distinguish money needed soon from money that can remain invested." },
      risks: { title: "Understand risk", text: "An investment can lose value. Volatility describes price swings, while liquidity describes ease of sale. A long horizon does not prevent permanent loss." },
      instruments: { title: "Understand what you hold", text: "A share is a part of a company, a bond is a debt claim, and an ETF is an exchange-traded fund. A PEA or CTO is an account, not an investment in itself." },
      markets: { title: "Understand markets", text: "Europe, the United States and the BRVM have different rules, hours, currencies and information sources. The same company may have several listings; official documents differ from opinions." },
      follow: { title: "Track and review your decisions", text: "The journal records written decisions and dates. Valuation uses actual quantities held and their last available quote. Overlaps between funds may reveal concentration; they do not necessarily mean an error." },
    },
  },
  es: {
    title: "Empezar con sencillez",
    intro: "Lo esencial para comprender el dinero, los mercados y los riesgos en un orden claro. No hace falta comprar ni suscribirse para leer esta guía.",
    shortLink: "Descubrir la guía para principiantes",
    cta: "Continuar con los 8 cursos gratuitos",
    termsLabel: "Palabras que conviene conocer",
    courseLabel: "Cursos gratuitos relacionados",
    exampleTitle: "Ejemplo ficticio: ¿qué significa rentabilidad?",
    example: "Diez acciones adquiridas por 10 € cuestan 100 € antes de gastos. Si cada acción cotiza después a 9 €, los títulos valen 90 €; si se han percibido realmente 5 € de dividendos, la pérdida económica es de 5 € antes de gastos e impuestos, es decir, −5 %. Sin una operación de venta, la caída de cotización sigue sin realizarse. Importan el precio, la cantidad, los gastos, los dividendos cobrados y la fecha de valoración; una aportación prevista no demuestra que se haya hecho una compra.",
    distinctionTitle: "Invertir y hacer trading: la diferencia",
    distinction: "Invertir suele consistir en mantener activos con un objetivo a medio o largo plazo. El trading implica a menudo compras y ventas más frecuentes para intentar aprovechar las variaciones de precios. Ambas prácticas entrañan riesgo de pérdida; ni un horizonte largo, ni la rapidez, ni un gráfico garantizan ganancias. Horizon sirve para aprender, documentar y seguir las propias decisiones, no para generar señales ni cursar órdenes.",
    sourcesTitle: "Fuentes oficiales de información",
    marketTitle: "Una cotización no siempre es instantánea",
    market: "Una cotización puede estar en tiempo real, diferida (publicada con retraso) o corresponder al último precio de cierre. La fuente y la hora indican de qué se trata. Un dato ausente no equivale a cero. El precio mostrado no garantiza el precio de compra o venta. Las cantidades en EUR, USD y XOF se muestran siempre por separado.",
    notice: "Guía educativa general; sin recomendación sobre un título, importe o asignación. Los ejemplos son ficticios y no predicen resultados futuros.",
    fullGlossary: "Ver todo el glosario",
    steps: {
      budget: { title: "Comprender el presupuesto", text: "Los ingresos, los gastos y la reserva disponible cumplen funciones distintas. El horizonte ayuda a diferenciar el dinero necesario pronto del que puede permanecer invertido." },
      risks: { title: "Comprender el riesgo", text: "Una inversión puede perder valor. La volatilidad describe las oscilaciones del precio y la liquidez, la facilidad de venta. Un horizonte largo no impide una pérdida definitiva." },
      instruments: { title: "Comprender qué se posee", text: "Una acción representa una parte de una empresa, una obligación un derecho de crédito y un ETF un fondo cotizado. El PEA o la CTO son cuentas, no inversiones por sí mismas." },
      markets: { title: "Comprender los mercados", text: "Europa, Estados Unidos y la BRVM tienen reglas, horarios, divisas y fuentes distintas. Una misma empresa puede cotizar en varios mercados; un documento oficial no es una opinión." },
      follow: { title: "Seguir y revisar las decisiones", text: "El diario conserva las decisiones escritas y las fechas. La valoración se basa en las cantidades realmente poseídas y su última cotización disponible. Los solapamientos entre fondos pueden revelar concentración; no significan necesariamente un error." },
    },
  },
};

export function beginnerGuide(locale: Locale) {
  const copy = COPY[locale];
  return { ...copy, steps: STEPS.map((s) => ({ ...s, ...copy.steps[s.id] })) };
}

export const beginnerSources = [
  { label: "AMF", url: "https://www.amf-france.org/fr/espace-epargnants" },
  { label: "Banque de France", url: "https://www.mesquestionsdargent.fr" },
  { label: "SEC · Investor.gov", url: "https://www.investor.gov" },
  { label: "BRVM", url: "https://www.brvm.org" },
  { label: "BCEAO", url: "https://www.bceao.int" },
] as const;
