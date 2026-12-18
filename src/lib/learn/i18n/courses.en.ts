/**
 * English version of the 8 courses. Facts identical to the French source
 * (courses.data.ts, checked on 17/12/2026). Acronyms kept as-is: PEA, BRVM,
 * XOF, TER, T+2, ISIN, SGI, IRVM, DC/BR, AMF-UMOA.
 * False friends avoided: « actions » = shares (not "actions"), « placement » =
 * investment, « plus-value » = gain, « courtage » = brokerage fees.
 */
import type { BlockTranslations, CourseTranslations } from "./types.ts";

export const BLOCKS_EN: BlockTranslations = {
  "0": { title: "Block 0 — Foundations", subtitle: "Risks, horizon and the basics of financial education" },
  A: { title: "Block A — US markets", subtitle: "How they work, the USD, styles and factual reading" },
  B: { title: "Block B — Europe and the PEA", subtitle: "Euronext, the PEA framework, eligible ETFs" },
  C: { title: "Block C — BRVM and West Africa", subtitle: "XOF, SGI, T+2, dividends and liquidity" },
};

export const COURSES_EN: CourseTranslations = {
  "0.1": {
    title: "Risks, advantages and drawbacks of investing",
    summary:
      "Investing in the stock market means holding shares in companies or funds whose value changes every day. A potentially higher return than a savings account goes hand in hand with a risk of loss. This course presents five notions that frame any thinking: capital loss, volatility, liquidity, horizon and discipline.",
    keyPoints: [
      "Capital loss: the value of an equity investment can fall over a long period, even below the amount invested.",
      "Volatility: the size of price movements. High volatility means large swings, up as well as down, over short periods.",
      "Liquidity: how easily a security can be bought or sold quickly without moving its price. A thinly traded security can be hard to sell at the expected price.",
      "Horizon: how long the money can stay invested without being needed. The shorter it is, the less time a temporary fall has to be recovered.",
      "Discipline: rules written in advance (amount, frequency, review criterion) limit decisions taken on impulse.",
      "Possible advantages: sharing in companies' activity, possible dividends, diversification. Drawbacks: uncertainty, fees, tax, time spent monitoring.",
    ],
    limits: [
      "Past performance is not a reliable indicator of future performance.",
      "Diversification reduces some specific risks but not overall market risk.",
      "This course does not say whether investing suits you, or for what amount: that depends on your personal situation.",
    ],
    sourceLabels: ["AMF — savers' section (in French)", "La finance pour tous (IEFP, in French)"],
    quiz: {
      "0.1-q1": {
        prompt: "What does “capital loss” mean?",
        options: {
          a: "The brokerage fees paid on each order",
          b: "The value of the investment can become lower than the amount invested",
          c: "The loss of purchasing power due only to inflation",
        },
        explanation: "Capital loss means an investment value below the initial amount. Fees and inflation are other, separate effects.",
      },
      "0.1-q2": {
        prompt: "A security is described as “illiquid” when…",
        options: {
          a: "It pays few dividends",
          b: "Its price never changes",
          c: "It trades in small volumes, which can make it hard to sell at the expected price",
        },
        explanation: "Liquidity measures how easily something can be traded. An illiquid security may be executed only in part, or far from the last price.",
      },
      "0.1-q3": {
        prompt: "What is the point of setting a review criterion in advance?",
        options: {
          a: "To limit decisions taken on impulse",
          b: "To remove the risk of a fall",
          c: "To know the future price of the security",
        },
        explanation: "A rule written in advance helps you decide methodically. It does not remove any risk and predicts nothing.",
      },
    },
  },
  "0.2": {
    title: "The basics of financial education",
    summary:
      "Before any risky investment, a few basics: know your budget, build an emergency fund, understand compound interest, measure the cumulative effect of fees and never add up amounts expressed in different currencies.",
    keyPoints: [
      "Budget: separate income, fixed expenses and variable expenses to know the amount actually available each month.",
      "Emergency fund: a reserve available immediately, in a product whose value does not fluctuate, kept separate from stock market investments.",
      "Compound interest: reinvested gains themselves produce gains. €1,000 at a fictitious rate of 5% is worth €1,050 after one year, then €1,102.50 after two years.",
      "Fees and friction: brokerage, fund ongoing charges, bid/ask spread, currency conversion fees… add up. For the same performance, 1% in annual fees reduces the final value by about 9.6% after 10 years.",
      "Keeping currencies separate: EUR 300 and USD 200 do not make “500”. Adding them without a dated conversion distorts the reading; that is why the Journal shows separate totals for each currency.",
    ],
    limits: [
      "The rates used are fictitious and only illustrate the calculations.",
      "The right size for an emergency fund depends on each situation (expenses, income stability).",
      "Actual fees vary between providers: check their fee schedules.",
    ],
    sourceLabels: ["La finance pour tous (IEFP, in French)", "Banque de France — financial education (in French)"],
    quiz: {
      "0.2-q1": {
        prompt: "What is the main purpose of an emergency fund?",
        options: {
          a: "To get the highest possible return",
          b: "To cope with the unexpected without having to sell investments at a bad time",
          c: "To place stock market orders faster",
        },
        explanation: "It acts as a safety cushion, available at once, so you do not depend on the value of risky investments.",
      },
      "0.2-q2": {
        prompt: "€1,000 invested at a fictitious rate of 5% a year, with interest reinvested, is worth after 2 years:",
        options: { a: "€1,100", b: "€1,105", c: "€1,102.50" },
        explanation: "1,000 × 1.05 = €1,050 in year 1, then 1,050 × 1.05 = €1,102.50. The extra €2.50 comes from interest on interest.",
      },
      "0.2-q3": {
        prompt: "You record EUR 300 and USD 200 in your journal. Which presentation is correct?",
        options: {
          a: "A total of 500",
          b: "EUR 300 and USD 200, shown separately",
          c: "A total of EUR 500",
        },
        explanation: "Two currencies cannot be added without a dated exchange rate. Showing them separately avoids a misreading.",
      },
    },
  },
  A1: {
    title: "How US markets work",
    summary:
      "US shares trade mainly on the NYSE and Nasdaq, in dollars (USD). Indices such as the S&P 500, the Nasdaq Composite or the Dow Jones summarise how a basket of shares moves. For an investor in euros, the value of a line also depends on the EUR/USD exchange rate.",
    keyPoints: [
      "Exchanges: NYSE and Nasdaq, open from 9:30 a.m. to 4 p.m. New York time (3:30 p.m. – 10 p.m. in Paris for most of the year; the gap changes for a few weeks a year when clocks change).",
      "Indices: S&P 500 (about 500 large companies, weighted by market capitalisation), Nasdaq Composite (strong technology presence), Dow Jones Industrial Average (30 stocks, price-weighted).",
      "Currency: prices are quoted in USD. If the dollar falls against the euro, the euro value of a line falls even if its dollar price does not move.",
      "Settlement: T+1 in the United States since May 2024 (securities and cash exchanged one business day after the trade).",
      "Account type: US shares are not PEA-eligible; they are usually held in an ordinary securities account (CTO). Dividends are subject to withholding tax whose rate depends on the tax treaty and formalities.",
      "Horizons: the same company can be analysed over the short, medium or long term; the risks taken into account are not the same.",
    ],
    limits: [
      "For an investor in euros, currency risk comes on top of market risk.",
      "US trading hours and public holidays differ from European calendars.",
      "The taxation of foreign dividends depends on your situation: check with your provider or the tax authorities.",
    ],
    sourceLabels: ["Investor.gov (SEC) — the basics", "SEC — EDGAR database"],
    quiz: {
      "A1-q1": {
        prompt: "In which currency are shares quoted on the NYSE?",
        options: { a: "In US dollars (USD)", b: "In euros (EUR)", c: "In the investor's currency" },
        explanation: "Prices are quoted in USD; converting to euros adds a currency effect.",
      },
      "A1-q2": {
        prompt: "A share price stays stable in dollars, but the dollar falls against the euro. In euros, the value of the line…",
        options: { a: "Rises", b: "Falls", c: "Does not change" },
        explanation: "Each dollar is worth fewer euros, so the same number of dollars represents a lower value in euros.",
      },
      "A1-q3": {
        prompt: "The S&P 500 is…",
        options: {
          a: "A US stock exchange",
          b: "A single share",
          c: "An index grouping about 500 large US companies",
        },
        explanation: "It is an index: a basket summarising how about 500 large companies listed in the United States move.",
      },
    },
  },
  A2: {
    title: "Investment styles, valuation and factual reading of US filings",
    summary:
      "“Growth”, “value”, “dividend” or passive management reflect different approaches, each with favourable and unfavourable phases. Valuation ratios compare a price with accounting data, but no single ratio says whether a security is expensive. Factual reading relies first on the official documents filed with the SEC.",
    keyPoints: [
      "Growth: companies whose revenue rises quickly, often valued at high multiples and sensitive to disappointments.",
      "Value: companies valued at lower multiples, sometimes because of real difficulties.",
      "Passive management (index fund) or active management (selection by a manager): the latter generally costs more and does not consistently do better than its index.",
      "P/E ratio = price ÷ earnings per share. Compare it within the same sector and over time; other ratios exist (enterprise value / EBITDA, dividend yield).",
      "Primary sources: 10-K annual report, 10-Q quarterly report and 8-K current reports, freely available on EDGAR. Distinguish published facts, estimates and opinions.",
      "Concrete risks to read: customer concentration, debt, dilution (issuing new shares), dependence on one product. A quantified invalidation condition, set in advance, shows when a thesis no longer holds.",
    ],
    limits: [
      "Ratios depend on accounting standards and presentation choices (adjusted earnings or not).",
      "Analysts' estimates can turn out to be wrong.",
      "A style can lag behind for several years.",
    ],
    sourceLabels: ["SEC — EDGAR database", "Investor.gov (SEC)"],
    quiz: {
      "A2-q1": {
        prompt: "The P/E ratio is calculated as…",
        options: {
          a: "The price divided by earnings per share",
          b: "The dividend divided by the price",
          c: "Revenue divided by debt",
        },
        explanation: "P/E = price ÷ earnings per share. The dividend divided by the price gives the dividend yield.",
      },
      "A2-q2": {
        prompt: "Where can you find the official annual report of a company listed in the United States?",
        options: {
          a: "On a discussion forum",
          b: "In the Form 10-K filed with the SEC (EDGAR database)",
          c: "In an advertisement from the company",
        },
        explanation: "The 10-K is the regulatory annual document; it is a primary source, unlike forums or promotional content.",
      },
      "A2-q3": {
        prompt: "A “quantified invalidation condition” is…",
        options: {
          a: "A profit target",
          b: "A guarantee given by the company",
          c: "A measurable criterion, set in advance, showing when a thesis no longer holds",
        },
        explanation: "Example: “the margin falls below 4% for two quarters in a row”. It is used to re-examine a thesis, not to promise a result.",
      },
    },
  },
  B1: {
    title: "European markets and the PEA framework",
    summary:
      "Euronext brings together several European exchanges (Paris, Amsterdam, Brussels, Lisbon, Dublin, Milan, Oslo). The PEA (French equity savings plan) is a French account that, under conditions, offers a tax advantage after 5 years. The rules change with the law: always check them on service-public.gouv.fr or with your provider.",
    keyPoints: [
      "Indices: CAC 40 (40 large stocks on the Paris stock exchange), Euro Stoxx 50 (50 large eurozone stocks).",
      "Settlement: T+2 in the European Union; the move to T+1 is set for 11 October 2027 by European regulation.",
      "PEA: one per adult whose tax residence is in France. Contribution cap of €150,000 for a standard PEA, €20,000 for an adult attached to their parents' tax household (service-public.gouv.fr, checked in 2026).",
      "Eligible securities: shares of companies headquartered in the European Union or the European Economic Area, and funds invested at least 75% in such securities.",
      "Tax: in principle, a withdrawal before the end of the 5th year closes the plan. After 5 years, gains are exempt from income tax but remain subject to social contributions, whose rate is set by law.",
      "Analysis horizon: the 5-year rule favours a long-term reading, but the horizon remains personal.",
    ],
    limits: [
      "Caps and rates can be changed by a finance act.",
      "Special cases (PEA-PME-ETI, insurance-based PEA, transfer, death) are not covered here.",
      "This course is not tax advice.",
    ],
    sourceLabels: ["Service-public.gouv.fr — Equity savings plan (in French)", "AMF — PEA (in French)", "ESMA — move to T+1"],
    quiz: {
      "B1-q1": {
        prompt: "What is the contribution cap of a standard PEA (rule in force in 2026, to be checked)?",
        options: { a: "€75,000", b: "€150,000", c: "€300,000" },
        explanation:
          "€150,000 in contributions for a standard PEA (€20,000 for an adult attached to their parents' tax household). The cap applies to contributions, not to the value of the plan.",
      },
      "B1-q2": {
        prompt: "What happens in principle if you withdraw before the end of the 5th year of the PEA?",
        options: { a: "The plan is closed", b: "Nothing in particular", c: "The contribution cap doubles" },
        explanation: "According to service-public.gouv.fr, any withdrawal before the end of the 5th year in principle closes the plan (exceptions exist).",
      },
      "B1-q3": {
        prompt: "Can a share of a US company be held directly in a PEA?",
        options: {
          a: "Yes, all listed shares are eligible",
          b: "Yes, if it pays a dividend",
          c: "No: the PEA is reserved for eligible European companies and funds holding at least 75% of them",
        },
        explanation: "A US share is not eligible. Some eligible ETFs nevertheless track global indices: course B2 explains how.",
      },
    },
  },
  B2: {
    title: "PEA-eligible ETFs: fees, replication, distribution and overlap",
    summary:
      "An ETF seeks to replicate an index. To read an ETF file, four reference points: ongoing charges (TER), the replication method, the distribution policy and the overlap with funds you already hold.",
    keyPoints: [
      "TER: annual fees taken from the fund's value. A TER of 0.20% represents about €2 a year for €1,000 invested.",
      "Physical replication: the fund holds the securities of the index, in full or as a sample.",
      "Synthetic replication: the fund holds other securities and receives the index performance through an exchange contract (swap) with a bank. This mechanism is what allows some PEA-eligible ETFs to track non-European indices; it adds a counterparty risk governed by regulation.",
      "Accumulating: dividends are reinvested in the fund. Distributing: they are paid out periodically to holders.",
      "Overlap: a “World” ETF and a “United States” ETF largely hold the same companies. Holding several of them then adds little diversification. This measure must always be dated.",
      "Tracking difference: an ETF's performance differs slightly from that of its index (fees, method, taxation of dividends).",
    ],
    limits: [
      "The TER is not the total cost: brokerage, bid/ask spread and any currency fees come on top.",
      "A fund's composition changes: an overlap measured on one date can change.",
      "A fund's PEA eligibility is checked in its official documentation (KID, prospectus).",
    ],
    sourceLabels: ["AMF — understanding ETFs (in French)", "Service-public.gouv.fr — PEA (in French)"],
    quiz: {
      "B2-q1": {
        prompt: "An ETF shows a TER of 0.20%. For €1,000 invested over the whole year, ongoing charges amount to about…",
        options: { a: "€0.20", b: "€2", c: "€20" },
        explanation: "0.20% of €1,000 = €2. These fees are taken from the fund's value, without a separate bill.",
      },
      "B2-q2": {
        prompt: "In synthetic replication, the index performance is obtained…",
        options: {
          a: "By holding every share in the index",
          b: "Through an exchange contract (swap) with a bank counterparty",
          c: "By following a manager's recommendations",
        },
        explanation: "The swap exchanges the performance of the basket held for that of the index, with a regulated counterparty risk.",
      },
      "B2-q3": {
        prompt: "Two ETFs show a strong overlap. This means…",
        options: {
          a: "They largely hold the same companies, which limits the additional diversification",
          b: "They have the same fees",
          c: "They belong to the same issuer",
        },
        explanation: "Overlap measures common holdings. It says nothing about fees or the issuer.",
      },
    },
  },
  C1: {
    title: "How the BRVM works",
    summary:
      "The BRVM (Bourse régionale des valeurs mobilières, the regional stock exchange), based in Abidjan, is the stock exchange shared by the eight WAEMU (UEMOA) countries: Benin, Burkina Faso, Côte d'Ivoire, Guinea-Bissau, Mali, Niger, Senegal and Togo. Securities are quoted in CFA francs (XOF). Orders go through an approved SGI and settlement takes place at T+2 since 4 December 2025.",
    keyPoints: [
      "Currency: XOF, with a fixed parity of 1 EUR = 655.957 XOF. This reference is indicative and non-contractual: exchange fees and bank conditions come on top.",
      "SGI: a management and intermediation company approved by the AMF-UMOA, the regional regulator. Only an SGI can transmit orders and keep the securities account.",
      "DC/BR: the Central Depository / Settlement Bank holds the securities and organises settlement.",
      "T+2: securities and cash are exchanged two business days after the trade. The market moved from T+3 to T+2 on 4 December 2025.",
      "Liquidity: many stocks trade in small volumes; an order may be executed only in part, or over several sessions.",
    ],
    limits: [
      "The parity is fixed but rests on a monetary agreement that can change.",
      "Access conditions for an investor living outside the WAEMU depend on the SGI chosen.",
      "Taxation varies with the issuer's country and the investor's country.",
    ],
    sourceLabels: ["BRVM — official website", "BCEAO"],
    quiz: {
      "C1-q1": {
        prompt: "In which currency are BRVM securities quoted?",
        options: { a: "In euros (EUR)", b: "In the WAEMU CFA franc (XOF)", c: "In dollars (USD)" },
        explanation: "The BRVM quotes in XOF. The reference 1 EUR = 655.957 XOF allows an indicative conversion.",
      },
      "C1-q2": {
        prompt: "Who transmits an investor's orders on the BRVM?",
        options: { a: "An approved SGI", b: "The central bank directly", c: "Any payment app" },
        explanation: "Only SGIs approved by the AMF-UMOA can act on the market on behalf of investors.",
      },
      "C1-q3": {
        prompt: "Since 4 December 2025, settlement on the BRVM takes place…",
        options: {
          a: "The same day (T+0)",
          b: "Three business days after the trade (T+3)",
          c: "Two business days after the trade (T+2)",
        },
        explanation: "The DC/BR moved the cycle from T+3 to T+2 on 4 December 2025.",
      },
    },
  },
  C2: {
    title: "Gross and net dividends, order book and limit orders",
    summary:
      "On the BRVM, dividends often play an important role. You need to distinguish the gross yield from the estimated net yield after withholding tax (IRVM), and understand the order book to avoid execution at an unexpected price on a thinly traded stock.",
    keyPoints: [
      "Gross yield = gross dividend ÷ price. Fictitious example: a dividend of 650 XOF for a price of 10,000 XOF, i.e. 6.5%.",
      "IRVM: a withholding tax whose rate depends on the issuer's country and the type of security. Fictitious example with a hypothetical 10% withholding: 650 XOF gross becomes 585 XOF net, i.e. 5.85%. Any net yield shown is an indicative, non-contractual estimate.",
      "A dividend is never certain in advance: it is voted by the general meeting and can be reduced or cancelled.",
      "Order book: the list of pending buy and sell orders, with prices and quantities. The gap between the best bid and the best ask is the spread.",
      "Limit order: it sets a maximum price when buying or a minimum price when selling; it may not be executed, or only in part. Market order: executed at the best available prices, sometimes far from the last price on a thinly traded security.",
    ],
    limits: [
      "IRVM rates vary between countries and can change.",
      "Tax in the investor's country of residence may apply on top, depending on tax treaties.",
      "The amounts used in this course are fictitious.",
    ],
    sourceLabels: ["BRVM — official website", "AMF-UMOA"],
    quiz: {
      "C2-q1": {
        prompt: "Gross dividend of 500 XOF, price of 10,000 XOF: what is the gross yield?",
        options: { a: "2%", b: "5%", c: "50%" },
        explanation: "500 ÷ 10,000 = 0.05, i.e. 5% before any withholding tax.",
      },
      "C2-q2": {
        prompt: "The net yield shown after IRVM is…",
        options: {
          a: "An indicative, non-contractual estimate that depends on the country and the situation",
          b: "An amount guaranteed by the stock exchange",
          c: "The same for all investors",
        },
        explanation: "The withholding rate varies and other taxes may apply: the net figure is only an indicative reference.",
      },
      "C2-q3": {
        prompt: "On a thinly traded stock, a limit order makes it possible…",
        options: {
          a: "To be executed immediately whatever happens",
          b: "To be sure of getting the last price shown",
          c: "To set the maximum price paid (buying) or the minimum price accepted (selling), at the risk of not being executed",
        },
        explanation: "The limit protects against an unexpected price; in return, execution is not certain.",
      },
    },
  },
};
