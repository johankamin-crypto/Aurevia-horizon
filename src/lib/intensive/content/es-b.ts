/** Formación intensiva — español, cursos 13 a 24 (mismo orden y respuestas que en francés). */
import type { LessonTranslation } from "../types.ts";

export const ES_B: Record<number, LessonTranslation> = {
  13: {
    title: "Las acciones: ser copropietario de una empresa",
    objective: "Entender qué es una acción, de dónde vienen sus posibles ganancias y pérdidas y cómo se forma su precio.",
    sections: [
      { heading: "Qué es una acción", body: "Una acción es una parte del capital de una empresa. Su titular, el accionista, es copropietario de la sociedad en proporción a sus acciones. Puede votar en la junta general y percibir una parte de los beneficios repartidos, llamada dividendo, cuando la empresa decide pagarlo. Nada obliga a una sociedad a pagar un dividendo, y su importe puede bajar o suprimirse de un año a otro." },
      { heading: "Cómo se forma el precio", body: "En un mercado bursátil, el precio de una acción resulta del encuentro entre órdenes de compra y órdenes de venta. Refleja las expectativas de los inversores sobre los resultados futuros de la empresa, los tipos de interés, la coyuntura y el sentimiento general. Por eso puede alejarse durante mucho tiempo de lo que algunos consideran su valor. El precio cambia de forma continua durante el horario de cotización." },
      { heading: "Ganancias y pérdidas posibles", body: "El resultado para el accionista combina la variación de la cotización (plusvalía o minusvalía) y los posibles dividendos. La pérdida puede llegar a la totalidad de lo invertido si la empresa quiebra, en una acción adquirida al contado, sin apalancamiento. Los gastos pueden sumarse; el préstamo, la venta en corto y los derivados tienen otros riesgos. Indicadores habituales: el beneficio por acción, el PER (precio sobre beneficio, sin relación con el plan de ahorro para la jubilación del curso 17) y la rentabilidad por dividendo. Son herramientas de lectura, no señales." },
    ],
    example: "Ejemplo ficticio: se adquieren 20 acciones a 50 € (1.000 €). Se paga un dividendo de 1,50 € por acción (30 €). Un año después, la acción cotiza a 46 €. Resultado antes de gastos e impuestos: (46 − 50) × 20 + 30 = −50 €, es decir, −5 %.",
    keyPoints: [
      "Una acción es una parte del capital de una empresa.",
      "El dividendo nunca es obligatorio y puede bajar o desaparecer.",
      "El precio refleja expectativas y varía de forma continua.",
      "Una acción adquirida sin apalancamiento puede perder todo su valor; los gastos son distintos.",
    ],
    limits: [
      "Indicadores como el PER se leen por comparación y no dicen si una acción va a subir o bajar.",
      "Este curso no cita ninguna empresa y no constituye una recomendación.",
    ],
    quiz: [
      { prompt: "Tener una acción es:", options: ["Prestar dinero a una empresa", "Tener una parte de su capital", "Tener una parte de sus deudas"], explanation: "El accionista es copropietario de la sociedad en proporción a sus acciones." },
      { prompt: "El dividendo es:", options: ["Pagado cada año, sea cual sea el resultado", "Fijado por la AMF para cada sociedad", "Repartido si la empresa lo decide"], explanation: "Nada obliga a la empresa a pagarlo, y su importe puede variar." },
      { prompt: "Para una acción adquirida al contado y sin apalancamiento, la pérdida máxima antes de gastos es:", options: ["La cantidad invertida", "El doble de lo invertido", "Sin límite"], explanation: "En caso de quiebra, la acción puede perder todo su valor, pero no más." },
      { prompt: "El precio de una acción resulta:", options: ["De una decisión de la AMF tomada cada mañana", "Del encuentro de órdenes de compra y de venta", "Del importe del último dividendo pagado a los accionistas"], explanation: "La oferta y la demanda en el mercado fijan el precio de forma continua." },
      { prompt: "En el ejemplo, ¿cuál es el resultado antes de gastos e impuestos?", options: ["+30 €", "−80 €", "−50 €"], explanation: "Minusvalía de 80 € compensada en parte por 30 € de dividendos: −50 €." },
    ],
  },
  14: {
    title: "Los bonos y su relación con los tipos",
    objective: "Entender qué es un bono, los riesgos que conlleva y por qué su precio varía con los tipos de interés.",
    sections: [
      { heading: "Prestar a un emisor", body: "Un bono es un título de deuda: el inversor presta dinero a un Estado o a una empresa. A cambio, el emisor prevé pagar intereses periódicos, llamados cupones, y devolver el capital al vencimiento. A diferencia del accionista, el bonista no es propietario de la empresa, pero en principio cobra antes que los accionistas en caso de dificultades." },
      { heading: "El riesgo de crédito", body: "El primer riesgo es que el emisor no pueda pagar los cupones o devolver el capital: es el riesgo de crédito, o de impago. Las agencias de calificación evalúan este riesgo con notas que van de AAA a las categorías especulativas. Un emisor considerado más frágil suele tener que ofrecer un tipo más alto para encontrar prestamistas. Un tipo alto indica, por tanto, a menudo un riesgo mayor." },
      { heading: "Precio y tipos evolucionan en sentido contrario", body: "Un bono puede revenderse en el mercado antes del vencimiento. Si los tipos de interés suben, los bonos nuevos pagan más: los antiguos, menos remunerados, ven bajar su precio. Si los tipos bajan, ocurre lo contrario. Esta sensibilidad es mayor cuanto más lejano es el vencimiento. Conservado hasta el vencimiento sin impago del emisor, el bono se devuelve a su valor previsto." },
    ],
    example: "Ejemplo ficticio: un bono de 1.000 € paga un cupón del 3 % (30 € al año) durante 5 años. Si los tipos de mercado pasan al 5 %, un comprador puede obtener 50 € al año en otro sitio: para que el bono antiguo siga siendo atractivo, su precio de reventa baja, aquí hacia unos 910 €.",
    keyPoints: [
      "Un bono es un préstamo a un Estado o a una empresa.",
      "El riesgo de crédito es el riesgo de que el emisor no devuelva.",
      "Un tipo más alto suele indicar un riesgo de crédito mayor.",
      "Cuando los tipos suben, el precio de los bonos existentes baja, y viceversa.",
    ],
    limits: [
      "Las notas de las agencias son opiniones y pueden revisarse.",
      "Los fondos de bonos no tienen un vencimiento único: su valor no vuelve mecánicamente a un importe previsto.",
    ],
    quiz: [
      { prompt: "Tener un bono es:", options: ["Ser accionista del emisor", "Haber prestado dinero a un emisor", "Tener una parte de un fondo inmobiliario"], explanation: "El bonista es un prestamista, no un propietario." },
      { prompt: "El cupón de un bono es:", options: ["El interés pagado por el emisor", "El precio de reventa en el mercado", "La nota asignada por una agencia"], explanation: "Es el interés previsto, pagado periódicamente." },
      { prompt: "Si los tipos de interés de mercado suben, el precio de los bonos existentes:", options: ["Sube", "No cambia", "Baja"], explanation: "Las nuevas emisiones pagan más: las antiguas pierden valor en la reventa." },
      { prompt: "Un emisor considerado más frágil suele tener que:", options: ["Ofrecer un tipo más bajo", "Ofrecer un tipo más alto", "Devolver antes"], explanation: "Compensa el riesgo de impago con una remuneración más alta." },
      { prompt: "La sensibilidad del precio a los tipos es mayor cuando:", options: ["El vencimiento es lejano", "El vencimiento es cercano, en menos de un año", "El cupón pagado cada año es alto"], explanation: "Cuanto más lejano el vencimiento, más reacciona el precio a las variaciones de tipos." },
    ],
  },
  15: {
    title: "Fondos de inversión y ETF",
    objective: "Entender el principio de un fondo, la gestión activa y pasiva, y el funcionamiento de un ETF.",
    sections: [
      { heading: "El principio de un fondo", body: "Un fondo de inversión (OICVM, FCP, SICAV) reúne el dinero de muchos ahorradores para invertirlo en un conjunto de títulos según una política definida. Cada ahorrador tiene participaciones cuyo valor, el valor liquidativo, sigue al de los títulos en cartera. El fondo da acceso a una diversificación difícil de construir en solitario con importes pequeños. Los activos del fondo están separados de los de la gestora." },
      { heading: "Gestión activa y gestión pasiva", body: "En la gestión activa, un gestor elige los títulos con el objetivo de superar un índice de referencia; sus gastos suelen ser más altos y, según los estudios comparativos publicados con regularidad, la mayoría de los fondos activos obtiene peores resultados que su índice a largo plazo, una vez descontados los gastos. En la gestión pasiva (o indexada), el fondo busca reproducir un índice, como uno de grandes empresas europeas o mundiales, con gastos más bajos." },
      { heading: "El ETF", body: "Un ETF es un fondo cuyas participaciones cotizan en bolsa. Un ETF indexado (o tracker) intenta seguir un índice; un ETF activo sigue una política definida por un gestor. Un ETF indexado puede replicar un índice adquiriendo títulos (réplica física) o mediante un contrato de permuta (réplica sintética). La cotización puede diferir del valor liquidativo. Referencias: estrategia, gastos corrientes, diferencia de seguimiento cuando proceda, divisa, tamaño y distribución o acumulación." },
    ],
    example: "Ejemplo ficticio: dos fondos replican el mismo índice. Uno tiene un 0,20 % de gastos corrientes y el otro un 1,80 %. Sobre 10.000 € y 20 años, con una subida regular del índice del 5 % anual, la diferencia de gastos supone unos 6.800 € de diferencia final (unos 25.500 € frente a 18.800 €).",
    keyPoints: [
      "Un fondo agrupa el ahorro para invertirlo en un conjunto de títulos.",
      "Gestión activa: intentar superar un índice, con gastos más altos.",
      "Gestión pasiva: reproducir un índice, con gastos más bajos.",
      "Un ETF es un fondo cotizado, indexado o activo, cuyos gastos y estrategia figuran en su documentación.",
    ],
    limits: [
      "Un ETF indexado está expuesto tanto a las caídas como a las subidas del índice. Los productos apalancados o inversos tienen mecanismos especiales y pueden no reproducir su evolución acumulada.",
      "El cálculo del ejemplo supone una subida constante, algo que no ocurre en los mercados.",
    ],
    quiz: [
      { prompt: "El valor liquidativo de un fondo es:", options: ["El valor de una participación del fondo", "El importe mínimo para invertir", "El total de gastos anuales"], explanation: "Sigue al valor de los títulos que tiene el fondo." },
      { prompt: "La gestión pasiva busca:", options: ["Superar el índice eligiendo títulos", "Reproducir un índice", "Limitar las caídas mediante la selección"], explanation: "Un fondo indexado replica un índice, en general con gastos más bajos." },
      { prompt: "Un ETF se distingue de un fondo clásico porque:", options: ["No tiene gastos de gestión", "Protege el capital invertido", "Cotiza y se negocia en sesión"], explanation: "Se negocia como una acción, durante el horario de cotización." },
      { prompt: "La réplica sintética funciona mediante:", options: ["La adquisición de todos los títulos del índice", "Un contrato de permuta con un banco", "Una selección de los mejores títulos"], explanation: "El fondo obtiene la rentabilidad del índice mediante un contrato de permuta (swap)." },
      { prompt: "En el ejemplo, ¿de dónde viene la diferencia de unos 6.800 €?", options: ["Solo de la diferencia de gastos", "De un error de seguimiento del índice", "De una diferencia fiscal"], explanation: "Ambos fondos replican el mismo índice; solo difieren los gastos." },
    ],
  },
  16: {
    title: "Los gastos y su efecto con el tiempo",
    objective: "Identificar los distintos gastos de una inversión y medir su efecto acumulado.",
    sections: [
      { heading: "Las familias de gastos", body: "Se distinguen los gastos de entrada (sobre aportaciones o suscripción), los gastos de intermediación (en cada orden de bolsa), los gastos corrientes anuales de un fondo, los gastos de gestión de un contrato o mandato, los gastos de custodia de la cuenta y los posibles gastos de salida o de traspaso. Algunos se ven en el extracto; otros se descuentan directamente del valor del fondo y pasan más desapercibidos." },
      { heading: "Dónde encontrarlos", body: "El documento de datos fundamentales (DFI) de un producto presenta sus costes y su efecto sobre la rentabilidad para varios periodos de mantenimiento. La tarifa de la entidad detalla intermediación y custodia. Cada año, las entidades deben enviar un resumen de los costes y gastos soportados. Comparar dos productos supone sumar todos los gastos, no solo el más visible." },
      { heading: "El efecto acumulado", body: "Los gastos se cobran cada año, suba o baje la inversión. También reducen la cantidad que genera interés compuesto: su efecto crece, por tanto, con el tiempo. Una diferencia de 1 punto de gastos anuales puede representar una parte importante de la ganancia final a 20 o 30 años. Los gastos son uno de los pocos parámetros conocidos de antemano, a diferencia de la rentabilidad futura." },
    ],
    example: "Ejemplo ficticio: 200 € aportados cada mes durante 25 años (60.000 € en total), con una subida bruta del 5 % anual. Con un 0,5 % de gastos anuales, el capital final es de unos 109.000 €; con un 2 %, de unos 88.700 €. La diferencia de gastos supone unos 20.000 €.",
    keyPoints: [
      "Gastos de entrada, intermediación, gastos corrientes, custodia, gestión: cada familia cuenta.",
      "El DFI presenta los costes y su efecto según el periodo de mantenimiento.",
      "Los gastos reducen la base que genera interés compuesto.",
      "Los gastos se conocen de antemano, a diferencia de la rentabilidad.",
    ],
    limits: [
      "Unos gastos bajos no hacen que un producto se adapte a una situación: el riesgo y el horizonte también cuentan.",
      "Los importes del ejemplo suponen una subida regular, poco realista en los mercados.",
    ],
    quiz: [
      { prompt: "Los gastos corrientes de un fondo:", options: ["Descontados del valor del fondo", "Facturados aparte en el extracto", "Pagados una sola vez, al entrar"], explanation: "Reducen el valor liquidativo y a menudo pasan desapercibidos." },
      { prompt: "¿Qué documento presenta los costes de un producto según el periodo de mantenimiento?", options: ["La tarifa del banco", "El documento de datos fundamentales (DFI)", "El extracto de cuenta enviado cada año"], explanation: "El DFI presenta los costes y su efecto sobre la rentabilidad." },
      { prompt: "¿Por qué el efecto de los gastos aumenta con el tiempo?", options: ["Porque los gastos suben cada año", "Porque la rentabilidad baja con el tiempo", "Porque reducen la base que capitaliza"], explanation: "Cada euro descontado deja de generar intereses los años siguientes." },
      { prompt: "Los gastos se cobran:", options: ["Solo los años de subida", "Suba o baje la inversión", "Solo en el momento de salir de la inversión"], explanation: "Se aplican cada año, sea cual sea la rentabilidad." },
      { prompt: "Entre estos elementos, ¿cuál se conoce de antemano?", options: ["Los gastos", "La rentabilidad futura", "La inflación futura"], explanation: "Los gastos figuran en los documentos; la rentabilidad futura es desconocida." },
    ],
  },
  17: {
    title: "Los envoltorios: cuenta de valores, PEA, assurance vie, PER",
    objective: "Distinguir la inversión (lo que se tiene) del envoltorio (el marco que la contiene) y conocer los grandes envoltorios franceses.",
    sections: [
      { heading: "Inversión y envoltorio", body: "Un mismo fondo o ETF puede tenerse en distintos envoltorios. El envoltorio es el marco jurídico y fiscal: determina lo que puede contener, los techos, la disponibilidad del dinero y la fiscalidad de las ganancias. Confundir ambos es frecuente. La elección de un envoltorio depende del horizonte, del uso previsto del dinero y de la situación fiscal de cada persona." },
      { heading: "Cuenta de valores y PEA", body: "La cuenta de valores ordinaria (CTO) no tiene límite legal de aportaciones y puede contener títulos de numerosos mercados, según los productos accesibles en la entidad y las normas aplicables; las plusvalías realizadas y los ingresos percibidos suelen tributar. El PEA clásico admite títulos y fondos que cumplen las condiciones, con un límite de aportaciones de 150.000 €. El plazo de cinco años comienza con la primera aportación; las ganancias retiradas después suelen estar exentas del impuesto sobre la renta, aunque se deben las cotizaciones sociales. La retirada antes de cinco años suele cerrar el plan, salvo excepciones." },
      { heading: "Assurance vie y PER", body: "La assurance vie (curso 10) ofrece gran flexibilidad y una fiscalidad más favorable tras ocho años. El plan de ahorro para la jubilación (PER) está pensado para preparar la jubilación: las aportaciones voluntarias pueden deducirse de la base imponible dentro de ciertos límites, pero el ahorro queda en principio inmovilizado hasta la jubilación, salvo los casos de rescate anticipado previstos por la ley, como la adquisición de la vivienda habitual o ciertos accidentes de la vida." },
    ],
    example: "Ejemplo ficticio: el mismo ETF de acciones europeas lo tiene Lucas en una CTO e Inès en un PEA abierto hace seis años. Con la misma ganancia, Lucas tributa por su plusvalía en cuanto deshace la inversión; Inès, tras cinco años, solo paga las cotizaciones sociales sobre la ganancia retirada.",
    keyPoints: [
      "La inversión es lo que se tiene; el envoltorio es el marco fiscal que la contiene.",
      "CTO: sin límite legal de aportaciones; acceso según la oferta y normas; las ganancias realizadas suelen tributar.",
      "PEA: títulos europeos admitidos, techo de 150.000 €, ventaja fiscal tras cinco años.",
      "PER: aportaciones deducibles dentro de límites, ahorro inmovilizado salvo casos previstos.",
    ],
    limits: [
      "Techos y reglas fiscales cambian: deben comprobarse en service-public.gouv.fr e impots.gouv.fr.",
      "El interés de un envoltorio depende de la situación fiscal de cada persona; este curso no recomienda ninguno.",
    ],
    quiz: [
      { prompt: "Un envoltorio fiscal determina en particular:", options: ["La cotización de los títulos", "La fiscalidad y la disponibilidad del dinero", "El nivel de riesgo de las inversiones"], explanation: "El envoltorio fija el marco jurídico y fiscal, no la rentabilidad de la inversión." },
      { prompt: "El techo de aportaciones de un PEA clásico es de:", options: ["150.000 €", "22.950 €", "100.000 €"], explanation: "El PEA clásico tiene un techo de 150.000 € de aportaciones." },
      { prompt: "La cuenta de valores ordinaria:", options: ["Se limita a títulos europeos", "Está exenta de impuestos tras 5 años", "No tiene límite legal de aportaciones"], explanation: "La CTO puede contener títulos de numerosos mercados, según la oferta y normas aplicables, sin límite legal de aportaciones." },
      { prompt: "Tras cinco años, las ganancias retiradas de un PEA:", options: ["Están exentas de todo gravamen", "Solo soportan cotizaciones sociales", "Están sujetas al gravamen fijo único"], explanation: "La exención afecta al impuesto sobre la renta; las cotizaciones sociales siguen debiéndose." },
      { prompt: "El ahorro de un PER está en principio:", options: ["Disponible en todo momento, sin condiciones", "Inmovilizado hasta la jubilación, salvo casos previstos", "Disponible tras cinco años"], explanation: "Existen rescates anticipados, por ejemplo para adquirir la vivienda habitual." },
    ],
  },
  18: {
    title: "Los principios de la fiscalidad del ahorro",
    objective: "Entender los grandes principios de la tributación de los rendimientos del ahorro en Francia, sin entrar en tipos que cambian.",
    sections: [
      { heading: "Qué tributa", body: "Los rendimientos del ahorro adoptan tres formas: intereses (libretas bancarias, bonos, depósitos a plazo), dividendos (acciones) y plusvalías (ganancia obtenida al deshacer una inversión). Una plusvalía solo tributa cuando se realiza; mientras se conserva el título, la plusvalía se llama latente. Las minusvalías realizadas pueden, bajo condiciones, compensarse con plusvalías de la misma naturaleza." },
      { heading: "Impuesto y cotizaciones sociales", body: "En Francia, estos rendimientos soportan en principio dos gravámenes: el impuesto sobre la renta y las cotizaciones sociales. Por defecto, se someten a un gravamen fijo único (PFU, o «flat tax») que agrupa ambos. Quien declara puede optar, de forma global, por la tributación según la escala progresiva del impuesto sobre la renta, interesante en algunas situaciones. Los tipos vigentes se publican en impots.gouv.fr." },
      { heading: "Los regímenes particulares", body: "Algunos productos tienen su propio régimen: libretas reguladas exentas, PEA tras cinco años, assurance vie con una reducción anual tras ocho años, PER con deducción a la entrada y tributación a la salida. Los rendimientos cobrados en el extranjero (dividendos de acciones estadounidenses, por ejemplo) pueden sufrir una retención en origen, compensada en parte según los convenios fiscales. La declaración anual recoge los importes del formulario fiscal (IFU) enviado por la entidad." },
    ],
    example: "Ejemplo ficticio: en mayo Sami deshace participaciones de un fondo con una plusvalía de 800 € y, en octubre, una acción con una minusvalía de 300 €. Sin perjuicio de las reglas de compensación, su plusvalía neta imponible del año es de 500 €.",
    keyPoints: [
      "Intereses, dividendos y plusvalías son los tres rendimientos del ahorro.",
      "Una plusvalía solo tributa una vez realizada.",
      "Por defecto se aplica el gravamen fijo único; es posible optar por la escala.",
      "Algunos envoltorios tienen su propio régimen fiscal.",
    ],
    limits: [
      "Tipos y reglas cambian con las leyes de presupuestos: solo impots.gouv.fr es la referencia.",
      "Este curso no sustituye el consejo de un profesional para una situación particular.",
    ],
    quiz: [
      { prompt: "Una plusvalía latente:", options: ["Tributa cada 31 de diciembre", "Solo tributa al deshacer la inversión", "Tributa en el momento de la adquisición"], explanation: "La tributación se produce al realizarla." },
      { prompt: "Por defecto, los rendimientos imponibles del ahorro se someten:", options: ["Al gravamen fijo único", "A la escala progresiva, sin opción", "Solo a las cotizaciones sociales"], explanation: "El PFU se aplica por defecto, con opción por la escala progresiva." },
      { prompt: "Los dividendos de una acción extranjera pueden:", options: ["Estar exentos en Francia", "Tributar solo en el extranjero", "Sufrir una retención en origen"], explanation: "Puede aplicarse una retención en origen, compensada en parte según los convenios fiscales." },
      { prompt: "El formulario IFU enviado por la entidad sirve para:", options: ["Abrir una cuenta de valores en un banco", "Declarar los rendimientos del ahorro", "Calcular el techo restante del PEA"], explanation: "Resume los rendimientos que deben trasladarse a la declaración." },
      { prompt: "En el ejemplo, la plusvalía neta de Sami es de:", options: ["1.100 €", "800 €", "500 €"], explanation: "800 € de plusvalía menos 300 € de minusvalía compensable: 500 €." },
    ],
  },
  19: {
    title: "Las divisas y el riesgo de cambio (EUR, USD, XOF)",
    objective: "Entender cómo una divisa influye en el valor de una inversión y el caso particular del franco CFA (XOF).",
    sections: [
      { heading: "El riesgo de cambio", body: "Una inversión en una divisa distinta de la del ahorrador combina dos variaciones: la de la propia inversión y la del tipo de cambio. Una acción estadounidense que sube un 10 % en dólares puede rendir menos, o incluso perder, en euros si el dólar baja frente al euro en el mismo periodo. El efecto también funciona en sentido contrario. Algunos fondos están «cubiertos» frente a este riesgo, con un coste." },
      { heading: "El caso del franco CFA (XOF)", body: "El franco CFA de África Occidental (XOF), utilizado por los ocho países de la UEMOA y gestionado por el BCEAO, tiene una paridad fija con el euro: 1 EUR = 655,957 XOF. Mientras se mantenga esta paridad, no hay riesgo de cambio diario entre el euro y el XOF. En cambio, una inversión en XOF sigue expuesta a los riesgos propios del mercado correspondiente, como los de la BRVM, la bolsa regional." },
      { heading: "Nunca sumar divisas distintas", body: "Sumar 1.000 € y 1.000 $ no tiene sentido sin una conversión a un tipo y una fecha concretos. Para seguir un patrimonio repartido en varias divisas, es más claro presentar los totales por separado por divisa y, en su caso, una conversión indicativa y fechada. Es la regla que aplica el diario de Aurevia Horizon. También hay que tener en cuenta los gastos de cambio de los intermediarios." },
    ],
    example: "Ejemplo ficticio: 1.000 € se convierten en dólares a 1 EUR = 1,10 USD (1.100 $) y se invierten. Un año después, la inversión vale 1.210 $ (+10 %). Si el tipo ha pasado a 1 EUR = 1,21 USD, el valor en euros es de 1.000 €: ninguna ganancia en euros.",
    keyPoints: [
      "Una inversión en divisa extranjera combina la variación de la inversión y la del cambio.",
      "Un fondo «cubierto» limita el riesgo de cambio, con un coste.",
      "El XOF tiene una paridad fija con el euro: 1 EUR = 655,957 XOF.",
      "Los totales en divisas distintas se presentan por separado, nunca sumados tal cual.",
    ],
    limits: [
      "Una paridad fija depende de acuerdos monetarios que pueden cambiar.",
      "Los tipos de cambio futuros no son previsibles.",
    ],
    quiz: [
      { prompt: "Una acción estadounidense sube un 10 % en dólares. En euros, el resultado:", options: ["Siempre es +10 %, como en dólares", "Depende también de la evolución del dólar", "Siempre supera el +10 % en euros"], explanation: "La variación del cambio se suma o se resta a la de la inversión." },
      { prompt: "La paridad entre el euro y el franco CFA (XOF) es:", options: ["1 EUR = 655,957 XOF", "Variable según el mercado", "1 EUR = 100 XOF"], explanation: "El XOF tiene una paridad fija con el euro." },
      { prompt: "Un fondo «cubierto» frente al riesgo de cambio:", options: ["Elimina todo riesgo de pérdida", "No tiene coste para el ahorrador", "Limita el efecto del cambio, con un coste"], explanation: "La cobertura tiene un coste y no protege frente a la caída de la propia inversión." },
      { prompt: "Sumar 1.000 € y 1.000 $ sin conversión:", options: ["Da 2.000 €", "No tiene sentido", "Da 2.000 $"], explanation: "Hay que convertir a un tipo y una fecha concretos, o presentar los totales por separado." },
      { prompt: "En el ejemplo, ¿por qué la ganancia en euros es nula?", options: ["La subida se compensa con la bajada del dólar", "La inversión bajó en dólares durante el año", "Los gastos de cambio absorbieron toda la ganancia"], explanation: "+10 % en dólares, pero el dólar perdió alrededor de un 9 % frente al euro: 1.210 / 1,21 = 1.000 €." },
    ],
  },
  20: {
    title: "El inmobiliario: poseer, alquilar o pasar por un producto",
    objective: "Comparar las grandes formas de exposición al inmobiliario y sus características de coste, liquidez y riesgo.",
    sections: [
      { heading: "Vivienda habitual e inversión en alquiler", body: "La vivienda habitual es ante todo un lugar para vivir; en Francia, la plusvalía de su reventa está exenta de impuestos. La inversión en alquiler busca rentas y una posible plusvalía. Implica gastos de adquisición (notaría, posibles honorarios de agencia), mantenimiento, impuesto sobre bienes inmuebles, riesgos de vacancia e impagos, y una fiscalidad de las rentas. La rentabilidad bruta (rentas anuales / precio) difiere claramente de la rentabilidad neta de gastos e impuestos." },
      { heading: "Inmobiliario en papel: SCPI y fondos inmobiliarios", body: "Las SCPI (sociedades civiles de inversión inmobiliaria francesas) adquieren y gestionan un parque de inmuebles, la mayoría de las veces oficinas, comercios o centros de salud, y reparten una parte de las rentas entre los partícipes. Permiten invertir importes pequeños con una gestión delegada. Sus gastos de suscripción suelen ser altos, la reventa de las participaciones puede tardar y su valor puede bajar, como han mostrado algunas caídas recientes." },
      { heading: "Financiación participativa e inmobiliario fraccionado", body: "La financiación participativa inmobiliaria puede tomar la forma de préstamos o suscripciones de títulos. El inmobiliario fraccionado puede significar títulos o derechos sobre rentas, según la estructura; no siempre supone ser propietario del inmueble. Para el crowdfunding de inversión sujeto al régimen europeo, la plataforma debe ser PSFP habilitado para operar en Francia (autorización francesa o pasaporte europeo). Para otras ofertas fraccionadas, el estatuto exigido depende de la estructura. Son posibles la pérdida parcial o total y la falta de liquidez. La sección Inmobiliario de Aurevia Horizon detalla estos mecanismos." },
    ],
    example: "Ejemplo ficticio: un estudio adquirido por 150.000 € (gastos incluidos) se alquila por 650 € al mes, es decir, 7.800 € al año: rentabilidad bruta del 5,2 %. Tras el impuesto sobre bienes inmuebles, los gastos no repercutibles, el seguro y un mes vacío (unos 2.300 € en total), la rentabilidad antes de impuestos baja a alrededor del 3,7 %.",
    keyPoints: [
      "La rentabilidad bruta de una vivienda en alquiler difiere mucho de la neta.",
      "Las SCPI agrupan un parque inmobiliario, con gastos de entrada a menudo altos.",
      "El valor de las participaciones de SCPI puede bajar y su reventa puede tardar.",
      "El crowdfunding de inversión exige un PSFP habilitado; otras ofertas fraccionadas pueden tener un estatuto distinto. Riesgo de pérdida.",
    ],
    limits: [
      "El inmobiliario es poco líquido: deshacerse de un inmueble o de participaciones puede llevar meses.",
      "Este curso no compara comprar y alquilar para una situación concreta.",
    ],
    quiz: [
      { prompt: "La rentabilidad bruta de una vivienda en alquiler se calcula:", options: ["Rentas anuales / precio de adquisición", "Rentas netas de gastos / precio", "Precio de reventa / precio de adquisición"], explanation: "Es la relación entre rentas anuales y precio, antes de gastos e impuestos." },
      { prompt: "Una SCPI:", options: ["Asegura el valor de sus participaciones siempre", "Gestiona inmuebles y reparte rentas", "Presta dinero a promotores inmobiliarios"], explanation: "Agrupa un parque inmobiliario; el valor de las participaciones puede bajar." },
      { prompt: "La reventa de participaciones de SCPI:", options: ["Es inmediata, como una acción", "La asegura la gestora", "Puede tardar"], explanation: "Hace falta encontrar un comprador o que la SCPI disponga de liquidez." },
      { prompt: "Para el crowdfunding inmobiliario sujeto al régimen europeo, la plataforma debe ser:", options: ["PSFP habilitado en Francia", "Simplemente inscrita en el ORIAS", "Una entidad bancaria"], explanation: "El estatuto PSFP puede proceder de una autorización francesa o de un pasaporte europeo. Los registros AMF y ESMA permiten comprobar la habilitación." },
      { prompt: "En el ejemplo, ¿por qué la rentabilidad pasa del 5,2 % a alrededor del 3,7 %?", options: ["Los gastos, el impuesto inmobiliario y la vacancia", "El impuesto sobre las rentas del año", "Los intereses del préstamo del estudio"], explanation: "7.800 € − 2.300 € = 5.500 €, alrededor del 3,7 % de 150.000 €." },
    ],
  },
  21: {
    title: "Los sesgos de comportamiento",
    objective: "Reconocer los principales sesgos que influyen en las decisiones financieras y las salvaguardas que limitan su efecto.",
    sections: [
      { heading: "Atajos mentales", body: "Las finanzas conductuales muestran que las decisiones financieras no siempre son racionales. La aversión a la pérdida hace sentir una pérdida con más fuerza que una ganancia del mismo importe. El exceso de confianza lleva a sobrestimar la propia capacidad de previsión. El sesgo de confirmación lleva a buscar la información que refuerza una idea ya formada. Estos sesgos son universales: conocerlos no los elimina, pero ayuda a detectarlos." },
      { heading: "Anclaje, efecto rebaño y disponibilidad", body: "El anclaje consiste en fijarse en una cifra de referencia, como el precio de adquisición de un título, en detrimento de la información nueva. El efecto rebaño empuja a hacer lo que hace la mayoría, por ejemplo invertir en aquello de lo que todo el mundo habla en las redes sociales. El sesgo de disponibilidad da demasiado peso a los acontecimientos recientes o espectaculares. Estos mecanismos amplifican los movimientos del mercado, al alza y a la baja." },
      { heading: "Salvaguardas", body: "Algunas prácticas limitan el efecto de los sesgos: escribir de antemano las propias reglas (importe, frecuencia, motivos de revisión), automatizar las aportaciones, fijar un plazo de reflexión antes de cualquier decisión importante, consultar las inversiones con menos frecuencia y llevar un diario de decisiones con sus motivos. Releer ese diario después permite distinguir una buena decisión de un resultado afortunado. Es el papel del diario de Aurevia Horizon." },
    ],
    example: "Ejemplo ficticio: Hugo adquirió un título a 40 €. Vale 28 € y Hugo se niega a plantearse cualquier revisión «hasta que vuelva a 40 €». El precio de adquisición actúa como ancla: no dice nada de la situación actual de la empresa.",
    keyPoints: [
      "La aversión a la pérdida hace sentir una pérdida con más fuerza que una ganancia equivalente.",
      "Exceso de confianza, confirmación, anclaje, efecto rebaño, disponibilidad: sesgos universales.",
      "Reglas escritas, automatización y plazo de reflexión limitan su efecto.",
      "Un diario de decisiones distingue una buena decisión de un resultado afortunado.",
    ],
    limits: [
      "Conocer los propios sesgos no basta para neutralizarlos.",
      "Este curso describe mecanismos, no juzga las decisiones de nadie.",
    ],
    quiz: [
      { prompt: "La aversión a la pérdida significa que:", options: ["Una pérdida pesa más que una ganancia igual", "Se evita toda pérdida invirtiendo poco", "Se sobrestima la propia capacidad de previsión"], explanation: "El dolor de una pérdida supera el placer de una ganancia equivalente." },
      { prompt: "Fijarse en el precio de adquisición para decidir es un ejemplo de:", options: ["Sesgo de confirmación", "Sesgo de anclaje", "Sesgo de disponibilidad"], explanation: "El precio de adquisición sirve de ancla, aunque no dice nada de la situación actual." },
      { prompt: "Invertir en aquello de lo que todos hablan en las redes sociales ilustra:", options: ["La aversión a la pérdida", "El exceso de confianza", "El efecto rebaño"], explanation: "El efecto rebaño empuja a seguir el comportamiento de la mayoría." },
      { prompt: "¿Cuál es una salvaguarda contra los sesgos?", options: ["Consultar las inversiones más a menudo", "Escribir de antemano las propias reglas", "Decidir en cuanto llega una noticia"], explanation: "Unas reglas escritas de antemano limitan las decisiones tomadas bajo la emoción." },
      { prompt: "Un diario de decisiones sirve sobre todo para:", options: ["Juzgar una decisión con independencia del resultado", "Prever la evolución futura de las cotizaciones", "Calcular más fácilmente los impuestos del año"], explanation: "Releer los motivos de una decisión permite juzgar su calidad con independencia del resultado." },
    ],
  },
  22: {
    title: "Detectar y evitar las estafas financieras",
    objective: "Reconocer las señales de las estafas más frecuentes y saber comprobar un intermediario.",
    sections: [
      { heading: "Las señales de alerta", body: "Las estafas financieras comparten rasgos comunes: promesa de rentabilidad alta y rápida, insistencia en que no hay nada que perder, presión para decidir rápido, contacto no solicitado (llamada, mensaje, anuncio en redes), petición de transferencia a una cuenta en el extranjero o de pago en criptoactivos, interlocutor que dice ser asesor de un banco conocido. Cuanto más atractiva es la promesa, más necesaria es la comprobación." },
      { heading: "Las formas frecuentes", body: "Entre los fraudes habituales: falsas inversiones en criptoactivos o en Forex, falsas libretas a tipo alto que usurpan el nombre de un banco, inversiones en bienes atípicos (vino, relojes, plazas de aparcamiento) presentadas como seguras, sistemas piramidales que pagan a los primeros participantes con el dinero de los siguientes, falsos asesores bancarios que piden validar una operación. Los estafadores suelen suplantar a sociedades autorizadas." },
      { heading: "Comprobar antes de actuar", body: "La AMF publica listas negras de sitios y sociedades no autorizados y advertencias. El registro ORIAS indica si un intermediario (asesor en inversiones financieras, corredor) está inscrito. El registro REGAFI recoge las entidades bancarias y de pago autorizadas. AMF Épargne Info Service responde a las preguntas de los ahorradores. En caso de estafa, presentar una denuncia y avisar a las autoridades son los pasos habituales." },
    ],
    example: "Ejemplo ficticio: Mariam recibe un mensaje que le propone una «libreta» al 9 % anual, «capital protegido», en nombre de un gran banco, que debe abrirse en 48 horas mediante transferencia a una cuenta en el extranjero. Tipo muy superior al de las libretas del mercado, urgencia y cuenta extranjera: tres señales de alerta juntas.",
    keyPoints: [
      "Rentabilidad alta, ausencia de riesgo anunciada y urgencia son señales de alerta.",
      "Los estafadores suelen suplantar a sociedades autorizadas.",
      "Las listas negras de la AMF y los registros ORIAS y REGAFI permiten comprobar.",
      "Un verdadero asesor bancario nunca pide sus claves ni la validación de una operación desconocida.",
    ],
    limits: [
      "No figurar en una lista negra no prueba que una oferta sea legítima.",
      "Las técnicas de fraude evolucionan: las advertencias de la AMF se actualizan con regularidad.",
    ],
    quiz: [
      { prompt: "¿Cuál es una señal de alerta típica de una estafa?", options: ["Se entrega un documento de datos fundamentales", "Presión para decidir en 48 horas", "Un asesor inscrito en el ORIAS"], explanation: "La urgencia impide comprobar: es una técnica clásica de fraude." },
      { prompt: "¿Dónde comprobar si un sitio de inversión figura entre los actores no autorizados?", options: ["En las listas negras de la AMF", "En las opiniones de clientes del sitio", "En el aviso legal del sitio"], explanation: "La AMF publica listas negras y advertencias." },
      { prompt: "Un sistema piramidal:", options: ["Una inversión en acciones muy diversificada", "Un producto de ahorro regulado", "Paga a los antiguos con el dinero de los nuevos"], explanation: "Se derrumba cuando los nuevos participantes ya no bastan." },
      { prompt: "Si un sitio no figura en las listas negras, ¿es necesariamente legítimo?", options: ["Sí, esas listas son completas", "No, también hay que comprobar la autorización", "Sí, si muestra un número de sociedad"], explanation: "Las listas negras no son exhaustivas; hay que comprobar la autorización." },
      { prompt: "El registro ORIAS permite comprobar:", options: ["La inscripción de un intermediario", "La autorización de una entidad bancaria", "La lista negra de sitios fraudulentos"], explanation: "El ORIAS recoge los intermediarios inscritos en seguros, banca y finanzas." },
    ],
  },
  23: {
    title: "Leer una información financiera",
    objective: "Saber dónde encontrar información fiable sobre un producto o una empresa y distinguirla de la comunicación comercial.",
    sections: [
      { heading: "Los documentos regulados", body: "Para un fondo o un producto de inversión, el documento de datos fundamentales (DFI) presenta en pocas páginas el objetivo, el indicador de riesgo de 1 a 7, los escenarios de rentabilidad y los costes. El folleto, más largo, detalla las reglas de funcionamiento. Para una empresa cotizada, el informe anual y los comunicados de resultados presentan su actividad, sus cuentas y sus riesgos. Estos documentos comprometen a su emisor." },
      { heading: "Información y comunicación", body: "Un anuncio, un vídeo de un influencer o un artículo patrocinado no tienen las mismas obligaciones que un documento regulado. La normativa exige que la comunicación comercial sea clara, exacta y no engañosa, y que presente los riesgos de forma equilibrada, pero sigue estando pensada para convencer. Un contenido remunerado debe indicarse como tal. Remontarse a la fuente regulada permite comprobar lo que se afirma." },
      { heading: "Leer una cifra con perspectiva", body: "Algunas preguntas ayudan a leer cualquier cifra: ¿en qué periodo se calcula? ¿Es antes o después de gastos e impuestos? ¿Es anualizada o acumulada? ¿Qué índice de referencia sirve de comparación? ¿Se presentan las rentabilidades pasadas con sus peores años? Una rentabilidad del 40 % en cinco años corresponde a alrededor de un 7 % anual, que no es la misma información." },
    ],
    example: "Ejemplo ficticio: un anuncio destaca «+60 %». El DFI revela que es una rentabilidad acumulada en diez años, antes de gastos, es decir, menos de un 5 % anual, con un año a −25 % y un indicador de riesgo de 6 sobre 7.",
    keyPoints: [
      "El DFI resume objetivo, riesgo (1 a 7), escenarios y costes de un producto.",
      "El informe anual y los comunicados de resultados informan sobre una empresa cotizada.",
      "La comunicación comercial debe ser equilibrada pero sigue pensada para convencer.",
      "Periodo, gastos, anualización e índice de referencia cambian el sentido de una cifra.",
    ],
    limits: [
      "Los escenarios de rentabilidad de un DFI son simulaciones, no previsiones.",
      "Este curso no evalúa ningún producto ni ninguna empresa.",
    ],
    quiz: [
      { prompt: "El DFI de un fondo presenta en particular:", options: ["Objetivo, riesgo, escenarios y costes", "Los resultados anuales de la gestora", "Las previsiones de cotización del gestor"], explanation: "Es un documento regulado breve y normalizado." },
      { prompt: "Un vídeo patrocinado sobre una inversión:", options: ["Tiene el mismo valor que un folleto", "Debe indicarse y busca convencer", "La AMF la controla de antemano"], explanation: "Debe indicarse y no sustituye a los documentos regulados." },
      { prompt: "Una rentabilidad del 40 % en cinco años corresponde a alrededor de:", options: ["Un 8 % anual", "Un 5 % anual", "Un 7 % anual"], explanation: "1,40 elevado a 1/5 da alrededor de 1,07, es decir, un 7 % anual." },
      { prompt: "Los escenarios de rentabilidad de un DFI son:", options: ["Simulaciones", "Compromisos del emisor", "Medias de los últimos 5 años"], explanation: "Son simulaciones que no aseguran ningún resultado." },
      { prompt: "En el ejemplo, ¿qué información cambia la lectura del «+60 %»?", options: ["Está anualizado en un periodo de diez años", "Es acumulado en diez años y antes de gastos", "Se calcula después de impuestos y de gastos"], explanation: "Acumulado en diez años y antes de gastos, corresponde a menos de un 5 % anual." },
    ],
  },
  24: {
    title: "Construir su propio método financiero",
    objective: "Reunir las nociones de la formación en un método personal, escrito y revisable, sin recomendación de producto.",
    sections: [
      { heading: "Las etapas en orden", body: "La formación sigue un orden lógico: conocer la propia situación (curso 1), llevar un presupuesto (curso 2), constituir un fondo de emergencia (curso 3), tratar las deudas caras (cursos 5 a 7) y solo después considerar inversiones adaptadas a cada horizonte (cursos 9 a 20). Este orden no es una regla, pero evita situaciones frágiles, como invertir en bolsa una cantidad que podría necesitarse al mes siguiente." },
      { heading: "Objetivos, horizontes, limitaciones", body: "Un método personal empieza por enumerar los objetivos (reserva, proyecto a 3 años, jubilación), su importe aproximado y su horizonte. Después vienen las limitaciones: tolerancia a las pérdidas, ingresos estables o no, situación familiar, conocimientos. Asociar cada objetivo a su horizonte ayuda a elegir categorías de productos coherentes, teniendo en cuenta que a menudo coexisten varios objetivos." },
      { heading: "Escribir, aplicar, revisar", body: "Un método escrito precisa: qué, cuánto, con qué frecuencia, en qué envoltorio y en qué ocasiones se revisará (cambio de situación, revisión anual). Puede seguirse en el diario de Aurevia Horizon. Para una recomendación personalizada, solo puede intervenir un profesional habilitado: en Francia, por ejemplo, un asesor en inversiones financieras (CIF) inscrito en el ORIAS o un proveedor de servicios de inversión habilitado, tras evaluar la situación." },
    ],
    example: "Ejemplo ficticio de estructura (sin producto): «Objetivo 1: reserva de 4 meses de gastos, horizonte inmediato, 150 €/mes hasta alcanzarla. Objetivo 2: proyecto a 4 años, 100 €/mes, producto poco arriesgado. Objetivo 3: largo plazo, 80 €/mes. Revisión cada enero o si cambia mi situación.»",
    keyPoints: [
      "Situación, presupuesto, reserva, deudas y después inversiones: un orden que evita situaciones frágiles.",
      "Cada objetivo tiene un importe, un horizonte y limitaciones.",
      "Un método escrito precisa qué, cuánto, cuándo y cuándo revisarlo.",
      "Una recomendación personalizada corresponde a un profesional habilitado para la actividad.",
    ],
    limits: [
      "Esta formación es educativa: no dice a nadie qué hacer con su dinero.",
      "Un método debe revisarse cuando cambia la situación.",
    ],
    quiz: [
      { prompt: "Según el orden lógico de la formación, ¿qué viene antes de las inversiones en bolsa?", options: ["Elegir un envoltorio fiscal", "Presupuesto, reserva y deudas caras", "Abrir una cuenta de valores"], explanation: "Este orden evita, por ejemplo, invertir en bolsa una cantidad necesaria a corto plazo." },
      { prompt: "Para cada objetivo, un método personal precisa en particular:", options: ["El importe y el horizonte", "El producto que elegir", "La cotización objetivo"], explanation: "Importe y horizonte orientan la elección de categorías de productos." },
      { prompt: "Un método escrito debe revisarse:", options: ["Solo cuando los mercados caen con fuerza", "Cada semana, por principio", "En una revisión o cuando cambia la situación"], explanation: "Una revisión regular y en los cambios de vida lo mantiene pertinente." },
      { prompt: "¿Quién puede dar una recomendación de inversión personalizada?", options: ["Una aplicación educativa", "Un CIF inscrito en el ORIAS", "Un influencer de finanzas"], explanation: "Solo un profesional habilitado puede dar un consejo personalizado tras analizar la situación." },
      { prompt: "Esta formación:", options: ["Indica qué productos elegir", "Busca un resultado financiero preciso", "Da nociones, no consejos"], explanation: "Aporta nociones y un método, sin recomendación personalizada." },
    ],
  },
};
