import type { IntensiveTranslation } from "../types.ts";
import { EN_A } from "./en-a.ts";
import { EN_B } from "./en-b.ts";

export const INTENSIVE_EN: IntensiveTranslation = {
  modules: {
    1: { title: "Module 1 — Budget and basics", subtitle: "Financial situation, budget, emergency fund, inflation" },
    2: { title: "Module 2 — Credit and debt", subtitle: "APR, compound interest, over-indebtedness, mortgages" },
    3: { title: "Module 3 — Savings and investments", subtitle: "Savings accounts, life insurance, risk and horizon, diversification" },
    4: { title: "Module 4 — Financial markets", subtitle: "Shares, bonds, funds and ETFs, fees" },
    5: { title: "Module 5 — Wrappers, tax, currencies, property", subtitle: "CTO, PEA, PER, tax, exchange rates, property" },
    6: { title: "Module 6 — Behaviour, protection and method", subtitle: "Biases, scams, reading information, personal method" },
  },
  lessons: { ...EN_A, ...EN_B },
};
