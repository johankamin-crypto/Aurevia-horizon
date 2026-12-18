/**
 * Glossaire en anglais et en espagnol (mêmes identifiants que glossary.data.ts).
 * Les acronymes restent inchangés ; le terme d'origine est rappelé quand il
 * est couramment cité en français (PEA, SGI, IRVM).
 */
import type { GlossaryTranslations } from "./types.ts";

export const GLOSSARY_EN: GlossaryTranslations = {
  ter: {
    term: "TER (ongoing charges)",
    definition:
      "Total annual charges of a fund or ETF, expressed as a percentage. They are taken directly from the fund's value, not billed separately. A TER of 0.20% corresponds to about €2 a year for €1,000 invested.",
  },
  replication_physique: {
    term: "Physical replication",
    definition: "Method by which an ETF actually holds the securities of the index it tracks, in full or as a representative sample.",
  },
  replication_synthetique: {
    term: "Synthetic replication",
    definition:
      "Method by which an ETF holds a basket of other securities and receives the index performance through an exchange contract (swap) with a bank. It adds a counterparty risk, governed by regulation.",
  },
  capitalisation_distribution: {
    term: "Accumulating / distributing",
    definition: "An accumulating fund reinvests the dividends it receives; a distributing fund pays them out periodically to holders.",
  },
  overlap: {
    term: "Overlap",
    definition:
      "Share of the companies held in common by two funds. A strong overlap means that holding both adds little extra diversification. This measure must be dated, as fund compositions change.",
  },
  liquidite: {
    term: "Liquidity",
    definition:
      "How easily a security can be bought or sold quickly without moving its price. An illiquid security trades in small volumes: execution may be partial or take place far from the last price.",
  },
  carnet_ordres: {
    term: "Order book",
    definition:
      "List of pending buy and sell orders on a security, with their prices and quantities. The gap between the best bid and the best ask is called the spread.",
  },
  ordre_cours_limite: {
    term: "Limit order",
    definition:
      "Order that sets the maximum price accepted when buying or the minimum price accepted when selling. It protects against execution at an unexpected price, but may not be executed, or only in part.",
  },
  ordre_marche: {
    term: "Market order",
    definition: "Order executed at the best price available when it arrives. On an illiquid security, that price can be far from the last price shown.",
  },
  horizon: {
    term: "Horizon",
    definition:
      "How long a sum can stay invested without being needed. Short, medium or long term: the shorter the horizon, the less time a temporary fall has to be recovered.",
  },
  perte_capital: {
    term: "Capital loss",
    definition: "Situation in which the value of an investment becomes lower than the amount invested. It can be temporary or permanent.",
  },
  volatilite: {
    term: "Volatility",
    definition: "Size of an asset's price movements over a period. High volatility means large swings, up as well as down.",
  },
  interets_composes: {
    term: "Compound interest",
    definition:
      "Mechanism by which reinvested gains in turn produce gains. Theoretical example: €1,000 at a fictitious rate of 5% a year is worth €1,050 after one year, then €1,102.50 after two years.",
  },
  epargne_precaution: {
    term: "Emergency fund",
    definition:
      "Reserve available immediately, held in a product whose value does not fluctuate, to cope with the unexpected without having to sell investments at a bad time.",
  },
  etf: {
    term: "ETF (exchange-traded fund)",
    definition: "Fund listed on a stock exchange that seeks to replicate how an index moves (for example a global or European equity index).",
  },
  indice: {
    term: "Stock market index",
    definition: "Basket of shares whose movement summarises that of a market or sector (CAC 40, S&P 500…). An index cannot be held directly: it can be approached through a fund.",
  },
  pea: {
    term: "PEA (French equity savings plan)",
    definition:
      "French tax-advantaged account reserved for eligible European shares and funds holding at least 75% of them. Tax advantage subject to a holding period (5 years). Rules to be checked on service-public.gouv.fr or with your provider.",
  },
  sgi: {
    term: "SGI (management and intermediation company)",
    definition: "Intermediary approved by the AMF-UMOA, the only one authorised to transmit stock market orders on the BRVM and to keep investors' securities accounts.",
  },
  reglement_t2: {
    term: "Settlement (T+1, T+2)",
    definition:
      "Time between the trade (T) and the actual exchange of securities for cash. BRVM: T+2 since 4 December 2025. European Union: T+2, move to T+1 scheduled for 11 October 2027. United States: T+1 since May 2024.",
  },
  irvm: {
    term: "Withholding tax / IRVM",
    definition:
      "Tax deducted from dividends before they are paid. On the BRVM, the IRVM (tax on income from securities) depends on the issuer's country and the type of security. Any “net” yield shown is an indicative, non-contractual estimate.",
  },
  xof: {
    term: "XOF (WAEMU CFA franc)",
    definition:
      "Currency of the eight WAEMU countries and of the BRVM. Fixed parity with the euro: 1 EUR = 655.957 XOF, an indicative, non-contractual reference (exchange fees and bank conditions not included).",
  },
  per: {
    term: "P/E ratio (price-to-earnings, PER in French)",
    definition: "Ratio between a share's price and its earnings per share. It is compared within the same sector and over time; on its own, it does not say whether a security is “expensive”.",
  },
};

export const GLOSSARY_ES: GlossaryTranslations = {
  ter: {
    term: "TER (gastos corrientes)",
    definition:
      "Total de gastos anuales de un fondo o de un ETF, expresado en porcentaje. Se descuentan directamente del valor del fondo, no se facturan aparte. Un TER del 0,20 % corresponde a unos 2 € al año por cada 1.000 € invertidos.",
  },
  replication_physique: {
    term: "Réplica física",
    definition: "Método por el cual un ETF posee realmente los títulos del índice que sigue, en su totalidad o mediante una muestra representativa.",
  },
  replication_synthetique: {
    term: "Réplica sintética",
    definition:
      "Método por el cual un ETF posee una cesta de otros títulos y recibe la rentabilidad del índice mediante un contrato de permuta (swap) con un banco. Añade un riesgo de contraparte, regulado por la normativa.",
  },
  capitalisation_distribution: {
    term: "Acumulación / distribución",
    definition: "Un fondo de acumulación reinvierte los dividendos recibidos; un fondo de distribución los abona periódicamente a los partícipes.",
  },
  overlap: {
    term: "Solapamiento (overlap)",
    definition:
      "Proporción de empresas que dos fondos poseen en común. Un solapamiento fuerte significa que mantener ambos aporta poca diversificación adicional. Este indicador debe estar fechado, porque la composición de los fondos evoluciona.",
  },
  liquidite: {
    term: "Liquidez",
    definition:
      "Facilidad con la que un título puede comprarse o venderse rápidamente sin hacer variar su precio. Un título poco líquido se negocia en volúmenes pequeños: la ejecución puede ser parcial o producirse lejos de la última cotización.",
  },
  carnet_ordres: {
    term: "Libro de órdenes",
    definition:
      "Lista de las órdenes de compra y de venta pendientes sobre un título, con sus precios y cantidades. La diferencia entre el mejor precio comprador y el mejor precio vendedor se llama diferencial (horquilla).",
  },
  ordre_cours_limite: {
    term: "Orden limitada",
    definition:
      "Orden que fija el precio máximo aceptado en la compra o el precio mínimo aceptado en la venta. Protege frente a una ejecución a un precio inesperado, pero puede no ejecutarse, o hacerlo solo en parte.",
  },
  ordre_marche: {
    term: "Orden de mercado",
    definition: "Orden ejecutada al mejor precio disponible en el momento de su llegada. En un título poco líquido, ese precio puede estar lejos de la última cotización mostrada.",
  },
  horizon: {
    term: "Horizonte",
    definition:
      "Tiempo durante el cual una cantidad puede permanecer invertida sin necesitarla. Corto, medio o largo plazo: cuanto más corto es el horizonte, menos tiempo tiene una caída temporal para compensarse.",
  },
  perte_capital: {
    term: "Pérdida de capital",
    definition: "Situación en la que el valor de una inversión queda por debajo de la cantidad invertida. Puede ser temporal o definitiva.",
  },
  volatilite: {
    term: "Volatilidad",
    definition: "Amplitud de las variaciones de precio de un activo en un periodo. Una volatilidad alta significa grandes oscilaciones, al alza y a la baja.",
  },
  interets_composes: {
    term: "Interés compuesto",
    definition:
      "Mecanismo por el cual las ganancias reinvertidas generan a su vez ganancias. Ejemplo teórico: 1.000 € a un tipo ficticio del 5 % anual valen 1.050 € al cabo de un año y luego 1.102,50 € al cabo de dos años.",
  },
  epargne_precaution: {
    term: "Fondo de emergencia",
    definition:
      "Reserva disponible de inmediato, en un producto cuyo valor no varía, para afrontar imprevistos sin tener que vender inversiones en un mal momento.",
  },
  etf: {
    term: "ETF (fondo cotizado)",
    definition: "Fondo que cotiza en bolsa y busca reproducir la evolución de un índice (por ejemplo, un índice de acciones mundiales o europeas).",
  },
  indice: {
    term: "Índice bursátil",
    definition: "Cesta de acciones cuya evolución resume la de un mercado o un sector (CAC 40, S&P 500…). Un índice no puede poseerse directamente: puede seguirse mediante un fondo.",
  },
  pea: {
    term: "PEA (plan de ahorro en acciones francés)",
    definition:
      "Cuenta fiscal francesa reservada a las acciones europeas elegibles y a los fondos que poseen al menos un 75 % de ellas. Ventaja fiscal sujeta a un plazo de permanencia (5 años). Reglas que deben comprobarse en service-public.gouv.fr o con su entidad.",
  },
  sgi: {
    term: "SGI (sociedad de gestión e intermediación)",
    definition: "Intermediario autorizado por la AMF-UMOA, el único habilitado para transmitir órdenes de bolsa en la BRVM y llevar las cuentas de valores de los inversores.",
  },
  reglement_t2: {
    term: "Liquidación (T+1, T+2)",
    definition:
      "Plazo entre la negociación (T) y el intercambio efectivo de los títulos por el efectivo. BRVM: T+2 desde el 4 de diciembre de 2025. Unión Europea: T+2, paso a T+1 previsto el 11 de octubre de 2027. Estados Unidos: T+1 desde mayo de 2024.",
  },
  irvm: {
    term: "Retención en origen / IRVM",
    definition:
      "Impuesto que se descuenta de los dividendos antes de su pago. En la BRVM, el IRVM (impuesto sobre la renta de los valores mobiliarios) depende del país del emisor y del tipo de título. Toda rentabilidad «neta» mostrada es una estimación indicativa y no contractual.",
  },
  xof: {
    term: "XOF (franco CFA de la UEMOA)",
    definition:
      "Divisa de los ocho países de la UEMOA y de la BRVM. Paridad fija con el euro: 1 EUR = 655,957 XOF, referencia indicativa y no contractual (comisiones de cambio y condiciones bancarias no incluidas).",
  },
  per: {
    term: "PER (price earnings ratio)",
    definition: "Relación entre la cotización de una acción y el beneficio por acción. Se compara dentro de un mismo sector y en el tiempo; por sí solo, no indica si un título está «caro».",
  },
};
