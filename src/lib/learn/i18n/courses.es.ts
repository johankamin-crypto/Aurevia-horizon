/**
 * Versión en español de los 8 cursos. Hechos idénticos a la fuente francesa
 * (courses.data.ts, verificados el 17/12/2026). Acrónimos conservados: PEA,
 * BRVM, XOF, TER, T+2, ISIN, SGI, IRVM, DC/BR, AMF-UMOA.
 * Falsos amigos evitados: « actions » = acciones, « placement » = inversión,
 * « courtage » = corretaje, « actualizar » ≠ « actualiser » (aquí: poner al día).
 */
import type { BlockTranslations, CourseTranslations } from "./types.ts";

export const BLOCKS_ES: BlockTranslations = {
  "0": { title: "Bloque 0 — Fundamentos", subtitle: "Riesgos, horizonte y bases de la educación financiera" },
  A: { title: "Bloque A — Mercados estadounidenses", subtitle: "Funcionamiento, el USD, estilos y lectura factual" },
  B: { title: "Bloque B — Europa y el PEA", subtitle: "Euronext, el marco del PEA, ETF elegibles" },
  C: { title: "Bloque C — BRVM y África Occidental", subtitle: "XOF, SGI, T+2, dividendos y liquidez" },
};

export const COURSES_ES: CourseTranslations = {
  "0.1": {
    title: "Riesgos, ventajas e inconvenientes de invertir",
    summary:
      "Invertir en bolsa significa poseer participaciones en empresas o fondos cuyo valor cambia cada día. Una rentabilidad potencialmente mayor que la de una cuenta de ahorro va unida a un riesgo de pérdida. Este curso presenta cinco nociones que enmarcan cualquier reflexión: pérdida de capital, volatilidad, liquidez, horizonte y disciplina.",
    keyPoints: [
      "Pérdida de capital: el valor de una inversión en acciones puede bajar de forma duradera, incluso por debajo de la cantidad invertida.",
      "Volatilidad: amplitud de las variaciones de precio. Una volatilidad alta implica grandes oscilaciones, al alza y a la baja, en periodos cortos.",
      "Liquidez: facilidad con la que un título se compra o se vende rápidamente sin mover su precio. Un título poco negociado puede ser difícil de vender al precio esperado.",
      "Horizonte: tiempo durante el cual el dinero puede permanecer invertido sin necesitarlo. Un horizonte largo da tiempo, pero nunca garantiza recuperar una pérdida.",
      "Disciplina: unas reglas escritas de antemano (importe, frecuencia, criterio de revisión) limitan las decisiones tomadas por impulso.",
      "Posibles ventajas: participar en la actividad de las empresas, posibles dividendos, diversificación. Inconvenientes: incertidumbre, comisiones, fiscalidad, tiempo de seguimiento.",
    ],
    limits: [
      "Las rentabilidades pasadas no presuponen las rentabilidades futuras.",
      "La diversificación reduce algunos riesgos específicos, pero no el riesgo de mercado en su conjunto.",
      "Este curso no indica si invertir le conviene ni por qué importe: depende de su situación personal.",
    ],
    sourceLabels: ["AMF — espacio para ahorradores (en francés)", "La finance pour tous (IEFP, en francés)"],
    quiz: {
      "0.1-q1": {
        prompt: "¿Qué significa «pérdida de capital»?",
        options: {
          a: "Las comisiones de corretaje pagadas en cada orden",
          b: "El valor de la inversión puede quedar por debajo de la cantidad invertida",
          c: "La pérdida de poder adquisitivo debida únicamente a la inflación",
        },
        explanation: "La pérdida de capital designa un valor de la inversión inferior a la cantidad inicial. Las comisiones y la inflación son otros efectos, distintos.",
      },
      "0.1-q2": {
        prompt: "Se dice que un título es «poco líquido» cuando…",
        options: {
          a: "Reparte pocos dividendos",
          b: "Su precio no varía nunca",
          c: "Se negocia en volúmenes pequeños, lo que puede dificultar su venta al precio esperado",
        },
        explanation: "La liquidez mide la facilidad de negociación. Un título poco líquido puede ejecutarse solo en parte o lejos de la última cotización.",
      },
      "0.1-q3": {
        prompt: "¿Para qué sirve fijar de antemano un criterio de revisión?",
        options: {
          a: "Para limitar las decisiones tomadas por impulso",
          b: "Para eliminar el riesgo de caída",
          c: "Para conocer el precio futuro del título",
        },
        explanation: "Una regla escrita de antemano ayuda a decidir con método. No elimina ningún riesgo ni predice nada.",
      },
    },
  },
  "0.2": {
    title: "Bases de la educación financiera",
    summary:
      "Antes de cualquier inversión con riesgo, algunas bases: conocer su presupuesto, constituir un fondo de emergencia, entender el interés compuesto, medir el efecto acumulado de las comisiones y no sumar nunca importes expresados en divisas diferentes.",
    keyPoints: [
      "Presupuesto: distinguir ingresos, gastos fijos y gastos variables para conocer la cantidad realmente disponible cada mes.",
      "Fondo de emergencia: reserva fácilmente disponible para imprevistos, separada de las inversiones arriesgadas. La protección del capital, los plazos de retirada y la inflación son cuestiones distintas.",
      "Interés compuesto: las ganancias reinvertidas generan a su vez ganancias. 1.000 € a un tipo ficticio del 5 % valen 1.050 € al cabo de un año y luego 1.102,50 € al cabo de dos años.",
      "Comisiones y fricción: corretaje, gastos corrientes de los fondos, diferencial de compra/venta, comisiones de cambio… se acumulan. Ejemplo simplificado: si se descuenta el 1 % del valor al final de cada año, tras 10 años queda alrededor del 90,4 % del valor que tendría la misma inversión sin esos gastos.",
      "Separación de divisas: 300 EUR y 200 USD no son «500». Sumarlos sin una conversión fechada falsea la lectura; por eso el Diario muestra totales separados por divisa.",
    ],
    limits: [
      "Los tipos utilizados son ficticios y solo sirven para ilustrar los cálculos.",
      "El importe adecuado de un fondo de emergencia depende de cada situación (gastos, estabilidad de los ingresos).",
      "Las comisiones reales varían según la entidad: consulte sus documentos de tarifas.",
    ],
    sourceLabels: ["La finance pour tous (IEFP, en francés)", "Banque de France — educación financiera (en francés)"],
    quiz: {
      "0.2-q1": {
        prompt: "¿Para qué sirve principalmente el fondo de emergencia?",
        options: {
          a: "Para obtener la mayor rentabilidad posible",
          b: "Para afrontar imprevistos sin tener que vender inversiones en un mal momento",
          c: "Para cursar órdenes de bolsa más rápido",
        },
        explanation: "Sirve de colchón de seguridad, disponible de inmediato, para no depender del valor de las inversiones con riesgo.",
      },
      "0.2-q2": {
        prompt: "1.000 € invertidos a un tipo ficticio del 5 % anual, con los intereses reinvertidos, valen al cabo de 2 años:",
        options: { a: "1.100 €", b: "1.105 €", c: "1.102,50 €" },
        explanation: "1.000 × 1,05 = 1.050 € el primer año, luego 1.050 × 1,05 = 1.102,50 €. Los 2,50 € adicionales proceden de los intereses sobre los intereses.",
      },
      "0.2-q3": {
        prompt: "Anota 300 EUR y 200 USD en su diario. ¿Qué presentación es correcta?",
        options: {
          a: "Un total de 500",
          b: "300 EUR y 200 USD, presentados por separado",
          c: "Un total de 500 EUR",
        },
        explanation: "Dos divisas no se suman sin un tipo de cambio fechado. Presentarlas por separado evita un error de lectura.",
      },
    },
  },
  A1: {
    title: "Funcionamiento de los mercados estadounidenses",
    summary:
      "Las acciones estadounidenses se negocian principalmente en el NYSE y el Nasdaq, en dólares (USD). Índices como el S&P 500, el Nasdaq Composite o el Dow Jones resumen la evolución de una cesta de acciones. Para un inversor en euros, el valor de una línea depende también del tipo de cambio EUR/USD.",
    keyPoints: [
      "Bolsas: NYSE y Nasdaq, abiertas de 9:30 a 16:00, hora de Nueva York (de 15:30 a 22:00 en París la mayor parte del año; la diferencia cambia algunas semanas al año con los cambios de hora).",
      "Índices: S&P 500 (unas 500 grandes empresas, ponderado por capitalización), Nasdaq Composite (fuerte presencia tecnológica), Dow Jones Industrial Average (30 valores, ponderado por precio).",
      "Divisa: la cotización es en USD. Si el dólar baja frente al euro, el valor en euros de una línea baja aunque su cotización en dólares no se mueva.",
      "Liquidación: T+1 en Estados Unidos desde mayo de 2024 (títulos y efectivo se intercambian un día hábil después de la negociación).",
      "Cuenta: las acciones estadounidenses no son elegibles para el PEA; suelen mantenerse en una cuenta de valores ordinaria (CTO). Los dividendos soportan una retención en origen cuyo tipo depende del convenio fiscal y de los trámites.",
      "Horizontes: una misma empresa puede analizarse a corto, medio o largo plazo; los riesgos considerados no son los mismos.",
    ],
    limits: [
      "Para un inversor en euros, el riesgo de cambio se suma al riesgo de mercado.",
      "Los horarios y festivos estadounidenses difieren de los calendarios europeos.",
      "La fiscalidad de los dividendos extranjeros depende de su situación: consúltelo con su entidad o con la administración tributaria.",
    ],
    sourceLabels: ["Investor.gov (SEC) — nociones básicas (en inglés)", "SEC — base EDGAR (en inglés)"],
    quiz: {
      "A1-q1": {
        prompt: "¿En qué divisa cotizan las acciones en el NYSE?",
        options: { a: "En dólares estadounidenses (USD)", b: "En euros (EUR)", c: "En la divisa del inversor" },
        explanation: "La cotización es en USD; la conversión a euros añade un efecto de cambio.",
      },
      "A1-q2": {
        prompt: "La cotización de una acción se mantiene estable en dólares, pero el dólar baja frente al euro. En euros, el valor de la línea…",
        options: { a: "Sube", b: "Baja", c: "No cambia" },
        explanation: "Cada dólar vale menos euros: la misma cantidad de dólares representa, por tanto, un valor menor en euros.",
      },
      "A1-q3": {
        prompt: "El S&P 500 es…",
        options: {
          a: "Una bolsa estadounidense",
          b: "Una acción individual",
          c: "Un índice que agrupa unas 500 grandes empresas estadounidenses",
        },
        explanation: "Es un índice: una cesta que resume la evolución de unas 500 grandes sociedades cotizadas en Estados Unidos.",
      },
    },
  },
  A2: {
    title: "Estilos de gestión, valoración y lectura factual de los informes de EE. UU.",
    summary:
      "Los estilos «crecimiento», «valor», «dividendo» o la gestión pasiva reflejan enfoques distintos, cada uno con fases favorables y desfavorables. Los ratios de valoración comparan un precio con datos contables, pero ningún ratio aislado indica si un título está caro. La lectura factual se apoya primero en los documentos oficiales presentados ante la SEC.",
    keyPoints: [
      "Crecimiento: empresas cuya cifra de negocios aumenta rápido, a menudo valoradas con múltiplos elevados y sensibles a las decepciones.",
      "Valor (value): empresas valoradas con múltiplos más bajos, a veces por dificultades reales.",
      "Gestión pasiva (fondo indexado) o activa (selección por un gestor): la segunda suele costar más y no supera sistemáticamente a su índice.",
      "PER = cotización ÷ beneficio por acción. Un beneficio nulo o negativo dificulta su interpretación. Se compara dentro del mismo sector y en el tiempo; existen otros indicadores (valor de empresa / beneficio antes de intereses, impuestos, depreciaciones y amortizaciones, rentabilidad por dividendo).",
      "Fuentes primarias: en EDGAR, las sociedades estadounidenses utilizan, entre otros, el 10-K anual, el 10-Q trimestral y el 8-K para hechos relevantes. Algunos emisores extranjeros utilizan el 20-F anual y el 6-K. Los hechos publicados se distinguen de las estimaciones y opiniones.",
      "Riesgos concretos que leer: concentración de clientes, endeudamiento, dilución (emisión de nuevas acciones), dependencia de un producto. Una condición de invalidación cuantificada, fijada de antemano, indica cuándo una tesis deja de sostenerse.",
    ],
    limits: [
      "Los ratios dependen de las normas contables y de opciones de presentación (beneficio ajustado o no).",
      "Las estimaciones de los analistas pueden resultar erróneas.",
      "Un estilo puede quedarse rezagado durante varios años.",
    ],
    sourceLabels: ["SEC — base EDGAR (en inglés)", "Investor.gov (SEC, en inglés)"],
    quiz: {
      "A2-q1": {
        prompt: "El PER se calcula como…",
        options: {
          a: "La cotización dividida por el beneficio por acción",
          b: "El dividendo dividido por la cotización",
          c: "La cifra de negocios dividida por la deuda",
        },
        explanation: "PER = cotización ÷ beneficio por acción. El dividendo dividido por la cotización da la rentabilidad por dividendo.",
      },
      "A2-q2": {
        prompt: "¿Dónde encontrar el informe anual oficial de una sociedad estadounidense sujeta a informes 10-K?",
        options: {
          a: "En un foro de discusión",
          b: "En el formulario 10-K presentado ante la SEC (base EDGAR)",
          c: "En un anuncio publicitario de la sociedad",
        },
        explanation: "El 10-K es el documento anual reglamentario; es una fuente primaria, a diferencia de los foros o de los contenidos promocionales.",
      },
      "A2-q3": {
        prompt: "Una «condición de invalidación cuantificada» es…",
        options: {
          a: "Un objetivo de ganancia",
          b: "Una garantía dada por la empresa",
          c: "Un criterio medible, fijado de antemano, que indica cuándo una tesis deja de sostenerse",
        },
        explanation: "Ejemplo: «el margen cae por debajo del 4 % dos trimestres seguidos». Sirve para reexaminar una tesis, no para prometer un resultado.",
      },
    },
  },
  B1: {
    title: "Mercados europeos y marco del PEA",
    summary:
      "Euronext agrupa varias bolsas europeas (París, Ámsterdam, Bruselas, Lisboa, Dublín, Milán, Oslo). El PEA (plan de ahorro en acciones francés) es una cuenta francesa que, bajo condiciones, ofrece una ventaja fiscal al cabo de 5 años. Las reglas cambian con la ley: compruébelas siempre en service-public.gouv.fr o con su entidad.",
    keyPoints: [
      "Índices: CAC 40 (40 grandes valores de la Bolsa de París), Euro Stoxx 50 (50 grandes valores de la zona euro).",
      "Liquidación: T+2 en la Unión Europea; el paso a T+1 está fijado para el 11 de octubre de 2027 por la normativa europea.",
      "PEA: uno por persona mayor de edad con domicilio fiscal en Francia. Límite de aportaciones de 150.000 € para un PEA clásico y de 20.000 € para un mayor de edad vinculado al hogar fiscal de sus padres (service-public.gouv.fr, verificado en 2026).",
      "Títulos admisibles: entre otros, ciertas acciones de sociedades europeas y fondos que cumplen las condiciones de admisión, normalmente incluida una cuota del 75 % de títulos admisibles. El lugar de cotización por sí solo no determina la admisión.",
      "Fiscalidad: el plazo de cinco años empieza con la primera aportación, fecha de apertura del plan, no con cada compra. Una retirada antes de cinco años suele cerrar el plan (hay excepciones). Después de cinco años, las ganancias retiradas suelen estar exentas del impuesto sobre la renta; siguen sujetas a las cotizaciones sociales.",
      "Horizonte de análisis: la regla de los 5 años favorece una lectura a largo plazo, pero el horizonte sigue siendo propio de cada persona.",
    ],
    limits: [
      "Los límites y tipos pueden modificarse mediante una ley de presupuestos.",
      "Los casos particulares (PEA-PME-ETI, PEA en seguro, traspaso, fallecimiento) no se tratan aquí.",
      "Este curso no constituye asesoramiento fiscal.",
    ],
    sourceLabels: ["Service-public.gouv.fr — Plan de ahorro en acciones (en francés)", "AMF — PEA (en francés)", "ESMA — paso a T+1"],
    quiz: {
      "B1-q1": {
        prompt: "¿Cuál es el límite de aportaciones de un PEA clásico (norma vigente en 2026, por verificar)?",
        options: { a: "75.000 €", b: "150.000 €", c: "300.000 €" },
        explanation:
          "150.000 € de aportaciones para un PEA clásico (20.000 € para un mayor de edad vinculado al hogar fiscal de sus padres). Este límite se aplica a las aportaciones, no al valor del plan.",
      },
      "B1-q2": {
        prompt: "¿Qué ocurre, en principio, si se retira dinero antes del final del 5.º año del PEA?",
        options: { a: "El plan se cierra", b: "Nada en particular", c: "El límite de aportaciones se duplica" },
        explanation: "Según service-public.gouv.fr, toda retirada antes del final del 5.º año conlleva, en principio, el cierre del plan (existen excepciones).",
      },
      "B1-q3": {
        prompt: "¿Se puede mantener directamente la acción de una sociedad estadounidense en un PEA?",
        options: {
          a: "Sí, todas las acciones cotizadas son elegibles",
          b: "Sí, si reparte dividendo",
          c: "No: solo se admiten los títulos y fondos que cumplen las condiciones del PEA",
        },
        explanation: "Una acción estadounidense no es elegible. Algunos ETF elegibles siguen, sin embargo, índices mundiales: el curso B2 explica cómo.",
      },
    },
  },
  B2: {
    title: "ETF elegibles para el PEA: comisiones, réplica, distribución y solapamiento",
    summary:
      "Un ETF es un fondo cotizado. Este curso trata los ETF indexados, que intentan seguir un índice; también existen ETF activos. Cuatro puntos de referencia: gastos corrientes (TER), réplica, distribución y solapamiento.",
    keyPoints: [
      "TER: gastos anuales descontados del valor del fondo. Un TER del 0,20 % representa unos 2 € al año sobre un valor medio de 1.000 €.",
      "Réplica física: el fondo posee los títulos del índice, en su totalidad o mediante una muestra.",
      "Réplica sintética: el fondo posee otros títulos y recibe la rentabilidad del índice mediante un contrato de permuta (swap) con un banco. Es este mecanismo el que permite a algunos ETF elegibles para el PEA seguir índices no europeos; añade un riesgo de contraparte regulado.",
      "Acumulación: los ingresos se reinvierten según la política del fondo. Distribución: pueden abonarse a los partícipes; el pago no está garantizado.",
      "Solapamiento (overlap): dos ETF pueden estar expuestos a las mismas empresas. Una comparación ponderada de posiciones comunes puede revelar concentración, no necesariamente un error. La fecha y la cobertura importan; en un ETF sintético, los títulos poseídos pueden diferir de los del índice.",
      "Diferencia de seguimiento: la rentabilidad de un ETF indexado puede diferir de la de su índice (gastos, método, fiscalidad de los ingresos).",
    ],
    limits: [
      "El TER no es el coste total: el corretaje, el diferencial de compra/venta y las posibles comisiones de cambio se suman.",
      "La composición de un fondo evoluciona: un solapamiento medido en una fecha puede cambiar.",
      "La elegibilidad de un fondo para el PEA se comprueba en su documentación oficial (DFI, folleto).",
    ],
    sourceLabels: ["AMF — comprender los ETF (en francés)", "Service-public.gouv.fr — PEA (en francés)"],
    quiz: {
      "B2-q1": {
        prompt: "Un ETF indica un TER del 0,20 %. Para 1.000 € invertidos durante todo el año, los gastos corrientes representan aproximadamente…",
        options: { a: "0,20 €", b: "2 €", c: "20 €" },
        explanation: "El 0,20 % de 1.000 € = 2 €. Estos gastos se descuentan del valor del fondo, sin factura aparte.",
      },
      "B2-q2": {
        prompt: "En una réplica sintética, la rentabilidad del índice se obtiene…",
        options: {
          a: "Adquiriendo todas las acciones del índice",
          b: "Mediante un contrato de permuta (swap) con una contraparte bancaria",
          c: "Siguiendo las recomendaciones de un gestor",
        },
        explanation: "El swap intercambia la rentabilidad de la cesta poseída por la del índice, con un riesgo de contraparte regulado.",
      },
      "B2-q3": {
        prompt: "Dos ETF presentan un fuerte solapamiento. Esto significa…",
        options: {
          a: "Que las posiciones comunes tienen un peso importante, lo que puede limitar la diversificación",
          b: "Que tienen las mismas comisiones",
          c: "Que pertenecen al mismo emisor",
        },
        explanation: "El solapamiento mide el peso de las posiciones comunes según los datos disponibles. No dice nada de los gastos ni del emisor y no implica vender.",
      },
    },
  },
  C1: {
    title: "Funcionamiento de la BRVM",
    summary:
      "La BRVM (Bourse régionale des valeurs mobilières, bolsa regional de valores), con sede en Abiyán, es la bolsa común de los ocho países de la UEMOA: Benín, Burkina Faso, Costa de Marfil, Guinea-Bisáu, Malí, Níger, Senegal y Togo. Los títulos cotizan en francos CFA (XOF). Las órdenes pasan por una SGI autorizada y la liquidación se efectúa en T+2 desde el 4 de diciembre de 2025.",
    keyPoints: [
      "Divisa: XOF, con una paridad fija 1 EUR = 655,957 XOF. Esta referencia es indicativa y no contractual: las comisiones de cambio y las condiciones bancarias se suman.",
      "SGI: sociedad de gestión e intermediación autorizada por la AMF-UMOA, el regulador regional. Solo ella transmite las órdenes y lleva la cuenta de valores.",
      "DC/BR: el Depositario central / Banco de liquidación custodia los títulos y organiza la liquidación.",
      "T+2: títulos y efectivo se intercambian dos días hábiles después de la negociación. El mercado pasó de T+3 a T+2 el 4 de diciembre de 2025.",
      "Liquidez: muchos valores se negocian en volúmenes pequeños; una orden puede ejecutarse solo en parte o a lo largo de varias sesiones.",
    ],
    limits: [
      "La paridad es fija, pero se basa en un acuerdo monetario que puede evolucionar.",
      "Las condiciones de acceso para un inversor residente fuera de la UEMOA dependen de la SGI elegida.",
      "La fiscalidad varía según el país del emisor y el del inversor.",
    ],
    sourceLabels: ["BRVM — sitio oficial (en francés)", "BCEAO (en francés)"],
    quiz: {
      "C1-q1": {
        prompt: "¿En qué divisa cotizan los valores de la BRVM?",
        options: { a: "En euros (EUR)", b: "En franco CFA de la UEMOA (XOF)", c: "En dólares (USD)" },
        explanation: "La BRVM cotiza en XOF. La referencia 1 EUR = 655,957 XOF permite una conversión indicativa.",
      },
      "C1-q2": {
        prompt: "¿Quién transmite las órdenes de un inversor en la BRVM?",
        options: { a: "Una SGI autorizada", b: "El banco central directamente", c: "Cualquier aplicación de pago" },
        explanation: "Solo las SGI autorizadas por la AMF-UMOA pueden intervenir en el mercado por cuenta de los inversores.",
      },
      "C1-q3": {
        prompt: "Desde el 4 de diciembre de 2025, la liquidación en la BRVM se efectúa…",
        options: {
          a: "El mismo día (T+0)",
          b: "Tres días hábiles después de la negociación (T+3)",
          c: "Dos días hábiles después de la negociación (T+2)",
        },
        explanation: "El DC/BR pasó el ciclo de T+3 a T+2 el 4 de diciembre de 2025.",
      },
    },
  },
  C2: {
    title: "Dividendos brutos y netos, libro de órdenes y orden limitada",
    summary:
      "En la BRVM, los dividendos suelen tener un peso importante. Hay que distinguir la rentabilidad bruta de la rentabilidad neta estimada tras la retención en origen (IRVM), y entender el libro de órdenes para evitar una ejecución a un precio inesperado en un valor poco líquido.",
    keyPoints: [
      "Rentabilidad bruta = dividendo bruto ÷ cotización. Ejemplo ficticio: 650 XOF de dividendo para una cotización de 10.000 XOF, es decir, un 6,5 %.",
      "IRVM: retención en origen cuyo tipo depende del país del emisor y del tipo de título. Ejemplo ficticio con una retención hipotética del 10 %: 650 XOF brutos se convierten en 585 XOF netos, es decir, un 5,85 %. Toda rentabilidad neta mostrada es una estimación indicativa y no contractual.",
      "Un dividendo nunca está asegurado de antemano: lo vota la junta general y puede reducirse o suprimirse.",
      "Libro de órdenes: lista de las ofertas de compra y de venta pendientes, con precios y cantidades. La diferencia entre el mejor precio comprador y el mejor precio vendedor forma el diferencial (horquilla).",
      "Orden limitada: fija un precio máximo en la compra o mínimo en la venta; puede no ejecutarse, o hacerlo solo en parte. Orden de mercado: se ejecuta a los mejores precios disponibles, a veces lejos de la última cotización en un título poco negociado.",
    ],
    limits: [
      "Los tipos de IRVM varían según el país y pueden cambiar.",
      "Puede añadirse una tributación en el país de residencia del inversor, según los convenios fiscales.",
      "Los importes utilizados en este curso son ficticios.",
    ],
    sourceLabels: ["BRVM — sitio oficial (en francés)", "AMF-UMOA (en francés)"],
    quiz: {
      "C2-q1": {
        prompt: "Dividendo bruto de 500 XOF y cotización de 10.000 XOF: ¿cuál es la rentabilidad bruta?",
        options: { a: "2 %", b: "5 %", c: "50 %" },
        explanation: "500 ÷ 10.000 = 0,05, es decir, un 5 % antes de cualquier retención en origen.",
      },
      "C2-q2": {
        prompt: "La rentabilidad neta mostrada después del IRVM es…",
        options: {
          a: "Una estimación indicativa y no contractual, que depende del país y de la situación",
          b: "Un importe garantizado por la bolsa",
          c: "Idéntica para todos los inversores",
        },
        explanation: "El tipo de retención varía y pueden añadirse otros impuestos: la cifra neta es solo una referencia indicativa.",
      },
      "C2-q3": {
        prompt: "En un valor poco líquido, una orden limitada permite…",
        options: {
          a: "Ejecutarse de inmediato pase lo que pase",
          b: "Obtener con seguridad la última cotización mostrada",
          c: "Fijar el precio máximo pagado (compra) o mínimo aceptado (venta), con el riesgo de no ejecutarse",
        },
        explanation: "El límite protege frente a un precio inesperado; a cambio, la ejecución no está asegurada.",
      },
    },
  },
};
