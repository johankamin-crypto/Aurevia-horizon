import type { IntensiveTranslation } from "../types.ts";
import { ES_A } from "./es-a.ts";
import { ES_B } from "./es-b.ts";

export const INTENSIVE_ES: IntensiveTranslation = {
  modules: {
    1: { title: "Módulo 1 — Presupuesto y bases", subtitle: "Situación financiera, presupuesto, fondo de emergencia, inflación" },
    2: { title: "Módulo 2 — Crédito y deudas", subtitle: "TAE, interés compuesto, sobreendeudamiento, préstamo hipotecario" },
    3: { title: "Módulo 3 — Ahorro e inversiones", subtitle: "Libretas, seguro de vida, riesgo y horizonte, diversificación" },
    4: { title: "Módulo 4 — Los mercados financieros", subtitle: "Acciones, bonos, fondos y ETF, gastos" },
    5: { title: "Módulo 5 — Envoltorios, fiscalidad, divisas, inmobiliario", subtitle: "CTO, PEA, PER, impuestos, cambio, inmuebles" },
    6: { title: "Módulo 6 — Comportamiento, protección y método", subtitle: "Sesgos, estafas, lectura de la información, método personal" },
  },
  lessons: { ...ES_A, ...ES_B },
};
