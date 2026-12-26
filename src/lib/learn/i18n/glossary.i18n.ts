/**
 * Glossaire en anglais et en espagnol (mêmes identifiants que glossary.data.ts).
 * Les acronymes restent inchangés ; le terme d'origine est rappelé quand il
 * est couramment cité en français (PEA, SGI, IRVM).
 */
import type { GlossaryTranslations } from "./types.ts";

export const GLOSSARY_EN: GlossaryTranslations = {
  ter: { term: "TER (ongoing charges)", definition: "Ratio of a fund's or ETF's annual ongoing charges, expressed as a percentage. Charges are reflected in the fund value; not all costs are included (brokerage, spread, currency conversion or possible transaction costs). A 0.20% TER represents around €2 a year on an average value of €1,000." },
  replication_physique: {
    term: "Physical replication",
    definition: "Method by which an ETF actually holds the securities of the index it tracks, in full or as a representative sample.",
  },
  replication_synthetique: {
    term: "Synthetic replication",
    definition:
      "Method by which an ETF holds a basket of other securities and receives the index performance through an exchange contract (swap) with a bank. It adds a counterparty risk, governed by regulation.",
  },
  capitalisation_distribution: { term: "Accumulating / distributing", definition: "An accumulating fund reinvests income according to its policy; a distributing fund may pay it to holders. A distribution is not guaranteed." },
  overlap: { term: "Overlap", definition: "Weighted share of common positions in two funds: for each common security, the smaller of the two weights is added. A strong overlap may limit additional diversification; it does not necessarily mean a duplicate to remove. A partial list gives only an observed lower bound. For a synthetic ETF, the actual holdings and the index exposure may differ." },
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
  ordre_marche: { term: "Market order", definition: "Order prioritising execution at available prices, without a price limit. It may execute at several prices, partially, or not at all; the last quote does not guarantee the execution price." },
  horizon: { term: "Horizon", definition: "How long a sum can remain invested without being needed. A long horizon gives more time for price movements, but losses can be permanent." },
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
  epargne_precaution: { term: "Emergency fund", definition: "Readily available savings set apart from risky investments for unexpected expenses. Capital protection, withdrawal times and loss of purchasing power through inflation are distinct issues." },
  etf: { term: "ETF (exchange-traded fund)", definition: "Fund whose units trade on an exchange. Index ETFs seek to replicate an index; active ETFs follow a managed strategy. Capital is not guaranteed." },
  indice: {
    term: "Stock market index",
    definition: "Basket of shares whose movement summarises that of a market or sector (CAC 40, S&P 500…). An index cannot be held directly: it can be approached through a fund.",
  },
  pea: { term: "PEA (French equity savings plan)", definition: "French tax-advantaged account for securities and funds meeting eligibility requirements. The five-year period starts when the plan opens, on the first payment, not on each purchase. Withdrawal and tax conditions can be checked with Service-Public or the account provider." },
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
  per: { term: "P/E ratio (price-to-earnings, PER in French)", definition: "Ratio between a share's price and its earnings per share. Zero or negative earnings make the ratio hard to interpret. It can be compared over time and within the same sector; alone, it does not establish a fair value." },
  action: { term: "Share", definition: "Security representing a part of a company's capital. Its value changes and any dividend is not guaranteed." },
  obligation: { term: "Bond", definition: "Debt security: under the contract, the issuer undertakes to repay principal and may pay interest. Default, a sale at a loss or rising interest rates may result in loss." },
  cto: { term: "CTO (ordinary securities account)", definition: "An account designed to hold financial securities. The available products, fees and tax rules depend on the broker, product and individual situation." },
  trading: { term: "Trading", definition: "Buying and selling securities, often more frequently than in long-term investing, to try to benefit from price swings. Losses and costs can be significant." },
  cours: { term: "Market quote", definition: "Observed market price of a security at a particular time. Quotes may be real-time, delayed or closing prices; they do not necessarily equal the actual transaction price." },
  dividende: { term: "Dividend", definition: "A possible payment by a company or fund to its security holders. Payment, amount and tax consequences are not guaranteed." },
  performance: { term: "Performance", definition: "Change in value over a period, accounting for income and fees according to the method used. Performance differs from the sum of contributions and from current portfolio value." },
  budget: { term: "Budget", definition: "A record of income and expenses over a period. It shows cash flows, not the value of all assets." },
  patrimoine: { term: "Net wealth", definition: "Estimated value of assets minus debts, at a given date and in the same currency." },
  inflation: { term: "Inflation", definition: "General increase in prices over a period. An unchanged sum of money may therefore lose purchasing power." },
  taeg: { term: "APR (TAEG in France)", definition: "Annual measure of borrowing cost, including interest and certain compulsory fees. It does not necessarily equal the nominal interest rate." },
  diversification: { term: "Diversification", definition: "Spreading exposure across different investments to reduce some concentration risks. It does not remove broad market risk." },
  allocation: { term: "Allocation", definition: "The split between different investment categories or asset classes. It is not in itself a recommendation." },
  assurance_vie: { term: "Assurance vie (French life insurance contract)", definition: "French contract that can contain different investment options. Access, possible capital protection, fees and taxation depend on its terms." },
  per_retraite: { term: "PER (French retirement savings plan)", definition: "Retirement savings wrapper, generally locked until retirement except in legally defined cases. Different from the French acronym PER for the P/E ratio." },
  scpi: { term: "SCPI (French real estate investment company)", definition: "Collective property investment whose units provide exposure to a portfolio of buildings. Income and resale are not guaranteed." },
  psfp: { term: "PSFP (European crowdfunding service provider)", definition: "European status for crowdfunding investment services within its scope. Permission to operate in France may come from French authorisation or a European passport." },
};

export const GLOSSARY_ES: GlossaryTranslations = {
  ter: { term: "TER (gastos corrientes)", definition: "Ratio de gastos corrientes anuales de un fondo o ETF, expresado en porcentaje. Se refleja en el valor del fondo y no incluye todos los costes (intermediación, diferencial, cambio o posibles gastos de transacción). Un TER del 0,20 % representa unos 2 € al año sobre un valor medio de 1.000 €." },
  replication_physique: {
    term: "Réplica física",
    definition: "Método por el cual un ETF posee realmente los títulos del índice que sigue, en su totalidad o mediante una muestra representativa.",
  },
  replication_synthetique: {
    term: "Réplica sintética",
    definition:
      "Método por el cual un ETF posee una cesta de otros títulos y recibe la rentabilidad del índice mediante un contrato de permuta (swap) con un banco. Añade un riesgo de contraparte, regulado por la normativa.",
  },
  capitalisation_distribution: { term: "Acumulación / distribución", definition: "Un fondo de acumulación reinvierte los ingresos según su política; uno de distribución puede abonarlos a los partícipes. Una distribución no está garantizada." },
  overlap: { term: "Solapamiento (overlap)", definition: "Proporción ponderada de las posiciones comunes de dos fondos: para cada título común se suma el menor de los dos pesos. Un solapamiento alto puede limitar la diversificación adicional; no es necesariamente un duplicado que se deba eliminar. Una lista parcial solo da un mínimo observado. En un ETF sintético, los títulos realmente poseídos y la exposición al índice pueden diferir." },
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
  ordre_marche: { term: "Orden de mercado", definition: "Orden que prioriza la ejecución a los precios disponibles, sin límite de precio. Puede ejecutarse a varios precios, parcialmente o no ejecutarse; la última cotización no garantiza el precio de la operación." },
  horizon: { term: "Horizonte", definition: "Tiempo durante el que una cantidad puede permanecer invertida sin necesitarla. Un horizonte largo da más tiempo para las variaciones de precios, pero las pérdidas pueden ser definitivas." },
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
  epargne_precaution: { term: "Fondo de emergencia", definition: "Reserva fácilmente disponible, separada de inversiones arriesgadas y destinada a imprevistos. La protección del capital, los plazos de retirada y la pérdida de poder adquisitivo por la inflación son cuestiones distintas." },
  etf: { term: "ETF (fondo cotizado)", definition: "Fondo cuyas participaciones cotizan en bolsa. Los ETF indexados intentan replicar un índice; los ETF activos siguen una estrategia gestionada. El capital no está garantizado." },
  indice: {
    term: "Índice bursátil",
    definition: "Cesta de acciones cuya evolución resume la de un mercado o un sector (CAC 40, S&P 500…). Un índice no puede poseerse directamente: puede seguirse mediante un fondo.",
  },
  pea: { term: "PEA (plan de ahorro en acciones francés)", definition: "Cuenta francesa con ventajas fiscales para títulos y fondos que cumplen las condiciones de admisión. El plazo de cinco años empieza al abrir el plan, con la primera aportación, no con cada compra. Las condiciones de retirada y fiscales se pueden consultar en Service-Public o en la entidad." },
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
  per: { term: "PER (ratio precio-beneficio)", definition: "Relación entre la cotización de una acción y el beneficio por acción. Con beneficios nulos o negativos resulta difícil de interpretar. Se compara dentro del mismo sector y a lo largo del tiempo; por sí solo no establece un valor justo." },
  action: { term: "Acción", definition: "Título que representa una parte del capital de una sociedad. Su valor cambia y los posibles dividendos no están garantizados." },
  obligation: { term: "Obligación (bono)", definition: "Título de deuda: según el contrato, el emisor se compromete a devolver el capital y puede pagar intereses. Un impago, una venta con pérdidas o una subida de tipos puede provocar pérdidas." },
  cto: { term: "CTO (cuenta de valores ordinaria)", definition: "Cuenta destinada a mantener títulos financieros. Los productos disponibles, gastos y normas fiscales dependen de la entidad, el producto y la situación." },
  trading: { term: "Trading", definition: "Compras y ventas de títulos, a menudo con más frecuencia que en la inversión a largo plazo, para intentar aprovechar las variaciones de precios. Las pérdidas y los gastos pueden ser importantes." },
  cours: { term: "Cotización", definition: "Precio de un título observado en un mercado en un instante determinado. Puede estar en tiempo real, diferido o ser de cierre; no equivale necesariamente al precio de la operación." },
  dividende: { term: "Dividendo", definition: "Importe que una empresa o un fondo puede distribuir a los tenedores de títulos. No están garantizados el pago, el importe ni las consecuencias fiscales." },
  performance: { term: "Rentabilidad", definition: "Variación del valor durante un periodo, teniendo en cuenta los ingresos y gastos según el método utilizado. La rentabilidad no equivale a la suma de las aportaciones ni al valor actual de la cartera." },
  budget: { term: "Presupuesto", definition: "Registro de ingresos y gastos durante un periodo. Muestra los flujos de dinero, no el valor de todos los bienes." },
  patrimoine: { term: "Patrimonio neto", definition: "Valor estimado de los bienes y activos menos las deudas, en una fecha determinada y una misma divisa." },
  inflation: { term: "Inflación", definition: "Aumento general de los precios durante un periodo. Una cantidad de dinero constante puede perder poder adquisitivo." },
  taeg: { term: "TAE (TAEG en Francia)", definition: "Indicador anual del coste del crédito, incluidos los intereses y ciertos gastos obligatorios. No equivale necesariamente al tipo nominal." },
  diversification: { term: "Diversificación", definition: "Reparto entre varias exposiciones para reducir ciertos riesgos de concentración. No elimina el riesgo de caída general." },
  allocation: { term: "Asignación", definition: "Reparto entre distintas categorías de inversión o clases de activos. Por sí sola no constituye una recomendación." },
  assurance_vie: { term: "Assurance vie (seguro de vida francés)", definition: "Contrato francés que puede contener diversos soportes. La disponibilidad, la posible protección del capital, los gastos y la fiscalidad dependen de sus condiciones." },
  per_retraite: { term: "PER (plan de ahorro para la jubilación francés)", definition: "Cuenta de ahorro para jubilación, en principio inmovilizada hasta entonces salvo casos previstos por la ley. No debe confundirse con el ratio bursátil PER." },
  scpi: { term: "SCPI (sociedad francesa de inversión inmobiliaria)", definition: "Inversión inmobiliaria colectiva cuyas participaciones dan exposición a una cartera de inmuebles. No están garantizados los ingresos ni la reventa." },
  psfp: { term: "PSFP (proveedor europeo de servicios de financiación participativa)", definition: "Estatuto europeo para los servicios de inversión participativa comprendidos en su ámbito. La habilitación en Francia puede proceder de una autorización francesa o un pasaporte europeo." },
};
