/** Formación intensiva — español, cursos 1 a 12 (mismo orden y respuestas que en francés). */
import type { LessonTranslation } from "../types.ts";

export const ES_A: Record<number, LessonTranslation> = {
  1: {
    title: "Hacer balance de la situación financiera",
    objective: "Saber elaborar un balance sencillo: lo que entra, lo que sale, lo que se posee y lo que se debe.",
    sections: [
      { heading: "Los flujos: ingresos y gastos", body: "Los flujos describen el dinero que circula cada mes. Entradas: salario neto, ingresos de actividad por cuenta propia, ayudas, pensiones, alquileres cobrados. Salidas: vivienda, alimentación, transporte, suscripciones, cuotas de préstamos, ocio. Revisar tres meses de extractos bancarios da una imagen más fiel que un solo mes, porque algunos gastos vuelven de forma irregular (seguro anual, impuestos, regalos, reparaciones)." },
      { heading: "El patrimonio: lo que se posee y lo que se debe", body: "El patrimonio es una fotografía en un momento dado. El activo agrupa lo que se posee: cuentas y libretas, ahorro invertido, vehículo, vivienda en su caso. El pasivo agrupa lo que se debe: capital pendiente de los préstamos, deudas con allegados, descubierto. La diferencia entre ambos es el patrimonio neto. Puede ser negativo al inicio de la vida laboral, por ejemplo tras un préstamo de estudios o de coche." },
      { heading: "El margen disponible y la capacidad de ahorro", body: "El margen disponible es lo que queda una vez pagados los gastos fijos (vivienda, préstamos, seguros, energía). La capacidad de ahorro es la parte de los ingresos que no se gasta en un mes medio. Estos dos indicadores sirven de base a todas las decisiones posteriores: constituir una reserva, devolver una deuda o invertir una cantidad. Evolucionan con la vida (cambio de empleo, nacimiento, mudanza)." },
    ],
    example: "Ejemplo ficticio: Awa cobra 1.900 € netos al mes. Sus gastos fijos suman 1.050 € (alquiler 700 €, préstamo del coche 180 €, seguros y energía 170 €). Su margen disponible es de 850 €. Sus gastos variables medios en tres meses son de 700 €: su capacidad de ahorro media es de unos 150 € al mes.",
    keyPoints: [
      "Los flujos (ingresos y gastos) se miden en varios meses para suavizar los gastos irregulares.",
      "El patrimonio neto es la diferencia entre lo que se posee y lo que se debe.",
      "El margen disponible es lo que queda tras los gastos fijos.",
      "La capacidad de ahorro es la base de toda decisión de ahorro o inversión.",
    ],
    limits: [
      "Este balance es declarativo: su calidad depende de la exactitud de los importes anotados.",
      "No dice qué hacer con el ahorro disponible: eso depende de la situación y los objetivos de cada persona.",
    ],
    quiz: [
      { prompt: "¿Por qué revisar varios meses de gastos en lugar de uno solo?", options: ["Algunos gastos solo aparecen una o dos veces al año", "El extracto de un solo mes suele estar incompleto en el banco", "Los ingresos varían más que los gastos de un mes a otro"], explanation: "Un seguro anual o una reparación pueden distorsionar un mes aislado; tres meses dan una media más fiel." },
      { prompt: "El patrimonio neto corresponde a:", options: ["La suma de los ingresos de un año", "Lo que se posee menos lo que se debe", "El saldo medio de la cuenta corriente en el año"], explanation: "Activo (lo que se posee) menos pasivo (lo que se debe): es el patrimonio neto." },
      { prompt: "El margen disponible se calcula:", options: ["Después del ocio y la alimentación", "Antes de pagar el alquiler y los préstamos", "Después de los gastos fijos"], explanation: "Es lo que queda una vez pagados los gastos fijos: vivienda, préstamos, seguros, energía." },
      { prompt: "¿Puede ser negativo el patrimonio neto?", options: ["Sí, si las deudas superan lo que se posee", "No, como mínimo es igual a cero", "Solo para una empresa, no para un hogar"], explanation: "Es frecuente al inicio de la vida laboral, por ejemplo tras un préstamo de estudios o de coche." },
      { prompt: "En el ejemplo de Awa, ¿de dónde sale la capacidad de ahorro de 150 €?", options: ["Del salario neto menos todos los gastos fijos", "Del margen disponible menos los gastos variables", "Del salario neto menos los gastos variables"], explanation: "Margen disponible (850 €) menos gastos variables medios (700 €): unos 150 € al mes." },
    ],
  },
  2: {
    title: "Elaborar y seguir un presupuesto",
    objective: "Conocer los principales métodos de presupuesto y entender cómo mantener uno en el tiempo.",
    sections: [
      { heading: "Tres métodos habituales", body: "El método de porcentajes reparte los ingresos netos en grandes bloques, por ejemplo una parte para las necesidades básicas, otra para los deseos y otra para el ahorro; la regla «50/30/20» que suele citarse es solo una referencia, no una norma. El método de los sobres asigna un importe fijo a cada categoría y se detiene cuando el sobre está vacío. El presupuesto «base cero» asigna cada euro a un uso concreto hasta que el saldo previsto es nulo." },
      { heading: "Fijo, variable, ocasional", body: "Clasificar los gastos en tres familias facilita el seguimiento. Los gastos fijos vuelven cada mes por un importe conocido (alquiler, suscripciones). Los variables cambian de un mes a otro (compra, combustible). Los ocasionales llegan una o dos veces al año (vacaciones, vuelta al cole, impuestos): dividirlos entre doce y apartar esa cantidad cada mes evita que desequilibren un solo mes." },
      { heading: "Seguir sin agotarse", body: "Un presupuesto útil es un presupuesto que se mantiene. Un repaso rápido cada semana y un balance mensual suelen bastar. Las aplicaciones bancarias clasifican automáticamente las operaciones, con errores que conviene corregir. Una hoja de cálculo sigue siendo una opción sencilla y gratuita. La diferencia entre lo previsto y lo real no es un fracaso: informa sobre los gastos reales y permite ajustar el presupuesto siguiente." },
    ],
    example: "Ejemplo ficticio: Karim paga 480 € de seguro del coche y del hogar una vez al año y unos 600 € de regalos en diciembre. Apartar (480 + 600) / 12 = 90 € al mes en una libreta evita un diciembre deficitario.",
    keyPoints: [
      "Porcentajes como 50/30/20 son referencias, no reglas universales.",
      "El método de los sobres limita cada categoría de gasto.",
      "Los gastos ocasionales se provisionan dividiendo su coste anual entre doce.",
      "La diferencia entre lo previsto y lo real sirve para ajustar, no para juzgar.",
    ],
    limits: [
      "Ningún método sirve para todos: ingresos irregulares, familia numerosa o zona cara cambian las proporciones.",
      "La clasificación automática de los bancos puede equivocarse y debe comprobarse.",
    ],
    quiz: [
      { prompt: "La regla «50/30/20» es:", options: ["Una regla fijada por el Banco de Francia", "Una referencia indicativa de reparto", "Un techo de gasto impuesto por los bancos"], explanation: "Es una referencia muy citada, que se adapta a cada situación; no es ni norma ni ley." },
      { prompt: "En el método de los sobres:", options: ["Cada categoría recibe un importe máximo fijado de antemano", "Los gastos se anotan después, sin ningún techo", "Cada euro recibe un uso hasta un saldo previsto nulo"], explanation: "Cada categoría recibe un importe; cuando el sobre está vacío, la categoría se agota ese mes." },
      { prompt: "¿Cómo integrar un gasto anual de 600 € en un presupuesto mensual?", options: ["Pagarlo cuando llegue, sin preparación", "Repartirlo entre los tres meses siguientes", "Apartar 50 € cada mes"], explanation: "600 € / 12 = 50 € reservados cada mes para no desequilibrar el mes del pago." },
      { prompt: "El combustible suele ser un gasto:", options: ["Fijo", "Variable", "Ocasional"], explanation: "Su importe cambia de un mes a otro según los trayectos y los precios." },
      { prompt: "Una diferencia entre presupuesto previsto y real significa:", options: ["Que el método de presupuesto elegido no sirve", "Que hay que rehacer el presupuesto desde cero", "Una información para ajustar lo que sigue"], explanation: "La diferencia muestra los gastos reales; sirve para corregir las previsiones." },
    ],
  },
  3: {
    title: "El fondo de emergencia",
    objective: "Entender el papel de una reserva disponible, las referencias para dimensionarla y dónde suele colocarse.",
    sections: [
      { heading: "¿Para qué sirve?", body: "El fondo de emergencia es una reserva destinada a los imprevistos: avería del coche, gastos médicos, pérdida de ingresos, reparación urgente. Sin él, un imprevisto suele financiarse con un descubierto o un préstamo, que cuestan intereses. No está pensado para rendir mucho: su cualidad principal es estar disponible de inmediato y no perder valor nominal en el momento en que se necesita." },
      { heading: "¿Qué importe?", body: "La referencia que suele citarse es de tres a seis meses de gastos corrientes. Se ajusta según la situación: ingresos irregulares, empleo precario, hijos a cargo o un vehículo imprescindible aconsejan una reserva mayor; un empleo estable y dos ingresos en el hogar pueden permitir una reserva más modesta. Se constituye poco a poco, con aportaciones periódicas, más que de una sola vez." },
      { heading: "¿Dónde se coloca?", body: "En Francia suele colocarse en libretas reguladas (Livret A, LDDS y LEP bajo condiciones de ingresos): capital disponible en todo momento, intereses exentos de impuestos y de cotizaciones sociales, tipo fijado por los poderes públicos. En caso de quiebra bancaria, los depósitos admisibles están generalmente cubiertos hasta 100.000 € por cliente y entidad. Livret A, LDDS y LEP tienen una garantía estatal separada, gestionada por el FGDR. Estas garantías no cubren las pérdidas de mercado. Invertida en bolsa, esta reserva podría bajar justo cuando se necesita." },
    ],
    example: "Ejemplo ficticio: los gastos corrientes de Léa son de 1.400 € al mes. Una reserva de tres a seis meses supone entre 4.200 € y 8.400 €. Aportando 200 € al mes, alcanza el mínimo de la horquilla en 21 meses.",
    keyPoints: [
      "El fondo de emergencia financia los imprevistos sin recurrir al crédito.",
      "La referencia habitual es de tres a seis meses de gastos, ajustada a cada situación.",
      "Su cualidad principal es la disponibilidad, no la rentabilidad.",
      "Los depósitos admisibles y las libretas Livret A, LDDS y LEP tienen garantías distintas en Francia.",
    ],
    limits: [
      "El tipo de las libretas reguladas cambia: puede ser inferior a la inflación en algunos periodos.",
      "El importe adecuado depende de cada situación; la referencia de tres a seis meses no es una regla.",
    ],
    quiz: [
      { prompt: "La cualidad principal de un fondo de emergencia es:", options: ["Una rentabilidad superior a la inflación", "La disponibilidad inmediata", "Una ventaja fiscal al aportar"], explanation: "Debe poder usarse enseguida, sin pérdida de valor nominal." },
      { prompt: "La referencia que suele citarse para su importe es:", options: ["De tres a seis meses de gastos corrientes", "Al menos doce meses de salario neto", "Un mes de gastos corrientes, no más"], explanation: "De tres a seis meses de gastos, a adaptar: ingresos irregulares o cargas familiares pueden justificar más." },
      { prompt: "¿Por qué evitar colocar esta reserva en acciones?", options: ["Las acciones no pueden revenderse con rapidez", "Las ganancias de las acciones tributan cada año", "Puede producirse una caída justo cuando se necesita"], explanation: "El valor de las acciones varía; el imprevisto puede llegar durante una caída." },
      { prompt: "¿Hasta qué importe cubre el FGDR los depósitos bancarios?", options: ["70.000 € por depositante y por banco", "100.000 € por depositante y por banco", "100.000 € por depositante, sumando todos los bancos"], explanation: "La garantía de depósitos cubre hasta 100.000 € por depositante y por entidad." },
      { prompt: "Los intereses del Livret A están:", options: ["Exentos de impuestos y de cotizaciones sociales", "Sujetos solo a cotizaciones sociales, sin impuesto", "Sujetos al gravamen fijo único"], explanation: "El Livret A está exento del impuesto sobre la renta y de cotizaciones sociales." },
    ],
  },
  4: {
    title: "Inflación y poder adquisitivo",
    objective: "Entender qué mide la inflación, su efecto sobre el ahorro y la diferencia entre rentabilidad nominal y real.",
    sections: [
      { heading: "Qué mide la inflación", body: "La inflación es la subida general y duradera de los precios. En Francia, el INSEE la mide con el índice de precios al consumo, calculado a partir de una cesta representativa de bienes y servicios. Una inflación del 3 % en un año significa que, de media, esa cesta cuesta un 3 % más que un año antes. Cada hogar vive una inflación algo distinta según lo que consume (alquiler, energía, alimentación, transporte)." },
      { heading: "Nominal y real", body: "La rentabilidad nominal es el tipo anunciado de una inversión. La real descuenta la inflación: aproximadamente, rentabilidad real ≈ rentabilidad nominal − inflación. Una libreta al 2 % con una inflación del 3 % hace perder al ahorro alrededor de un 1 % de poder adquisitivo al año, aunque el importe en euros aumente. A la inversa, una inflación baja hace más interesante en términos reales una rentabilidad modesta." },
      { heading: "Efectos sobre deudas e ingresos", body: "La inflación no solo tiene efectos negativos. Para quien tiene un préstamo a tipo fijo, aligera el peso real de las cuotas si sus ingresos suben. Para quien ahorra, erosiona el valor de las cantidades no remuneradas. Salarios, pensiones y alquileres pueden estar indexados, pero a menudo con retraso o solo en parte. Entender estos mecanismos ayuda a leer los tipos anunciados con perspectiva." },
    ],
    example: "Ejemplo ficticio: 10.000 € colocados al 2 % se convierten en 10.200 € en un año. Si los precios han subido un 3 %, harían falta 10.300 € para comprar la misma cesta que al principio: el poder adquisitivo de ese ahorro ha retrocedido alrededor de un 1 %.",
    keyPoints: [
      "La inflación es la subida general de los precios, medida en Francia por el INSEE.",
      "Rentabilidad real ≈ rentabilidad nominal − inflación.",
      "Un importe que crece en euros puede perder poder adquisitivo.",
      "Para un préstamo a tipo fijo, la inflación puede aligerar el peso real de la deuda.",
    ],
    limits: [
      "La fórmula real ≈ nominal − inflación es una aproximación, válida para tipos bajos.",
      "La inflación pasada no permite conocer la futura.",
    ],
    quiz: [
      { prompt: "En Francia, la inflación la mide principalmente:", options: ["El Banco Central Europeo por sí solo", "El INSEE, mediante el índice de precios", "El Banco de Francia, mediante el tipo de usura"], explanation: "El INSEE calcula el índice de precios al consumo a partir de una cesta representativa." },
      { prompt: "Una inversión al 2 % con una inflación del 3 % da una rentabilidad real de aproximadamente:", options: ["−1 %", "+1 %", "+2 %"], explanation: "2 % − 3 % ≈ −1 %: el poder adquisitivo retrocede." },
      { prompt: "La rentabilidad nominal es:", options: ["La rentabilidad después de inflación", "El tipo anunciado de la inversión", "La rentabilidad después de impuestos"], explanation: "Es el tipo anunciado, antes de tener en cuenta la inflación." },
      { prompt: "Para un préstamo a tipo fijo cuyo titular ve subir sus ingresos con los precios, la inflación:", options: ["Aumenta sus cuotas en euros", "Reduce el capital pendiente", "Aligera el peso real de sus cuotas"], explanation: "Las cuotas siguen iguales en euros mientras los ingresos suben." },
      { prompt: "¿La inflación del año pasado permite conocer la del próximo?", options: ["Sí, se repite de un año a otro", "No, puede cambiar", "Sí, la fija el Estado cada año"], explanation: "La inflación depende de muchos factores y varía con el tiempo." },
    ],
  },
  5: {
    title: "Entender un préstamo: tipo, TAE y coste total",
    objective: "Saber leer una oferta de préstamo: capital, plazo, tipo nominal, TAE (TAEG en Francia), cuota y coste total.",
    sections: [
      { heading: "Los elementos de un préstamo", body: "Un préstamo combina un capital prestado, un plazo y un tipo de interés. La cuota devuelve a la vez una parte del capital y los intereses. En un préstamo amortizable clásico, a tipo fijo y cuota constante, la parte de intereses es mayor al principio que al final, y la parte de capital aumenta conforme se devuelve la deuda. El cuadro de amortización, entregado con la oferta, detalla este reparto cuota a cuota." },
      { heading: "Tipo nominal y TAE", body: "El tipo nominal sirve para calcular los intereses. La TAE (en Francia, TAEG, tasa anual efectiva global) es más completa: incluye intereses, gastos de apertura, gastos de garantía y el seguro cuando es obligatorio. Es el indicador legal para comparar ofertas. No puede superar el tipo de usura, techo publicado periódicamente por el Banco de Francia según el tipo y el plazo del préstamo." },
      { heading: "Plazo y coste total", body: "Alargar el plazo reduce la cuota pero aumenta el coste total, porque los intereses corren durante más tiempo. El coste total del crédito es todo lo que se paga además del capital. Comparar dos ofertas solo por la cuota puede llevar a error. El plazo general de desistimiento del crédito al consumo es de 14 días naturales; la reforma del 20 de noviembre de 2026 prevé, entre otras cosas, ampliaciones cuando falta información obligatoria." },
    ],
    example: "Ejemplo ficticio: para 10.000 € prestados al 6 % (tipo nominal, sin gastos ni seguro, tipo mensual del 0,5 %; tipo anual efectivo aproximado del 6,17 %), la cuota es de unos 304 € a 3 años (coste total ≈ 950 €) y de unos 193 € a 5 años (coste total ≈ 1.600 €). La cuota baja, el coste total sube.",
    keyPoints: [
      "La cuota devuelve capital e intereses; a tipo fijo, la parte de intereses disminuye con el tiempo.",
      "La TAE incluye intereses, gastos y seguro obligatorio: es la que sirve para comparar.",
      "El tipo de usura limita la TAE permitida.",
      "Un plazo más largo reduce la cuota pero aumenta el coste total.",
    ],
    limits: [
      "Los importes del ejemplo están redondeados y son ficticios; solo la oferta de préstamo es vinculante.",
      "Este curso no dice si un préstamo se adapta a una situación concreta.",
    ],
    quiz: [
      { prompt: "¿Qué indicador permite comparar ofertas de préstamo?", options: ["El tipo nominal", "La TAE (TAEG)", "El importe de la cuota"], explanation: "La TAE incluye intereses, gastos y seguro obligatorio: es el indicador legal de comparación." },
      { prompt: "Alargar el plazo de un préstamo, con el mismo tipo:", options: ["Reduce la cuota y aumenta el coste total", "Reduce a la vez la cuota y el coste total", "Aumenta a la vez la cuota y el coste total"], explanation: "Los intereses corren más tiempo: cada cuota es menor pero el total pagado aumenta." },
      { prompt: "El tipo de usura es:", options: ["El tipo mínimo que debe ofrecer un banco", "El tipo medio de los préstamos del trimestre", "El techo legal de la TAE"], explanation: "Lo publica el Banco de Francia y un préstamo no puede superarlo." },
      { prompt: "Con tipo fijo y cuotas constantes, ¿qué parte es mayor al inicio que al final del préstamo?", options: ["Capital", "Intereses", "Gastos de apertura"], explanation: "La parte de intereses es alta al principio y luego disminuye en favor del capital." },
      { prompt: "El plazo general de desistimiento de un crédito al consumo es de:", options: ["14 días", "7 días", "30 días"], explanation: "En general, 14 días naturales; hay excepciones y ampliaciones según las circunstancias." },
    ],
  },
  6: {
    title: "El interés compuesto, en el ahorro y en la deuda",
    objective: "Entender cómo los intereses generan a su vez intereses y por qué este mecanismo funciona en ambos sentidos.",
    sections: [
      { heading: "El mecanismo", body: "Con el interés simple, solo rinde el capital inicial. Con el interés compuesto, los intereses obtenidos se suman al capital y generan a su vez intereses. La diferencia entre ambos parece pequeña al principio y luego crece con el tiempo. El factor decisivo es la duración: cuanto más larga, más marcado es el efecto de capitalización, con el mismo tipo." },
      { heading: "La regla del 72", body: "La regla del 72 da un orden de magnitud del tiempo necesario para duplicar una cantidad: 72 dividido entre el tipo anual. Al 4 % anual hacen falta unos 18 años; al 6 %, unos 12 años. Es una aproximación práctica, no un cálculo exacto. Supone un tipo constante e intereses reinvertidos, algo que no ocurre con las inversiones cuyo valor varía." },
      { heading: "La otra cara: las deudas", body: "El mismo mecanismo se aplica a las deudas. Un descubierto o un crédito revolvente no devuelto ve cómo los intereses se suman al saldo, que genera más intereses. Con tipos altos, una deuda puede crecer rápido si las devoluciones apenas cubren los intereses. Por eso las deudas a tipo alto suelen pesar más en un presupuesto que lo que rinde un ahorro en el mismo periodo." },
    ],
    example: "Ejemplo ficticio: 5.000 € colocados al 4 % anual, con intereses reinvertidos, se convierten en unos 6.080 € a los 5 años, 7.400 € a los 10 años y 10.960 € a los 20 años. Con interés simple, serían 9.000 € a los 20 años.",
    keyPoints: [
      "El interés compuesto también rinde sobre los intereses ya obtenidos.",
      "La duración es el factor que más amplifica el efecto.",
      "Regla del 72: 72 / tipo ≈ años para duplicar.",
      "El mecanismo también juega en contra en las deudas a tipo alto.",
    ],
    limits: [
      "Los cálculos suponen un tipo constante; una inversión de valor variable puede bajar.",
      "Gastos, impuestos e inflación reducen el efecto real del interés compuesto.",
    ],
    quiz: [
      { prompt: "Con el interés compuesto:", options: ["Solo el capital inicial genera intereses", "Los intereses obtenidos generan a su vez intereses", "El tipo de interés sube automáticamente cada año"], explanation: "Los intereses se suman al capital y generan a su vez intereses." },
      { prompt: "Según la regla del 72, una cantidad colocada al 6 % anual se duplica en unos:", options: ["6 años", "8 años", "12 años"], explanation: "72 / 6 = 12 años, como orden de magnitud." },
      { prompt: "¿Qué factor amplifica más el efecto del interés compuesto?", options: ["La duración de la inversión", "El importe de la primera aportación", "La frecuencia con que se consulta la cuenta"], explanation: "Con el mismo tipo, cuanto más larga la duración, más fuerte la capitalización." },
      { prompt: "Una deuda cuyas devoluciones apenas cubren los intereses:", options: ["Disminuye poco a poco hasta desaparecer", "Puede seguir alta, o incluso aumentar", "Se cancela automáticamente a los 5 años"], explanation: "Si el capital no baja, los intereses siguen corriendo sobre el mismo saldo o uno mayor." },
      { prompt: "La regla del 72 es:", options: ["Un cálculo exacto para toda inversión", "Una regla bancaria impuesta por ley", "Una aproximación práctica"], explanation: "Da un orden de magnitud suponiendo un tipo constante." },
    ],
  },
  7: {
    title: "Crédito al consumo y sobreendeudamiento",
    objective: "Distinguir las formas de crédito al consumo, detectar las señales de alerta y conocer el procedimiento de sobreendeudamiento.",
    sections: [
      { heading: "Las formas habituales", body: "El préstamo personal financia un importe fijo, devuelto en cuotas constantes. El crédito vinculado está ligado a una compra concreta (coche, electrodoméstico): si la operación se anula, el crédito también. El crédito revolvente pone a disposición una reserva de dinero que se reconstituye con las devoluciones; sus tipos suelen ser más altos. El pago fraccionado en varios plazos también es un crédito, a veces con gastos." },
      { heading: "Las señales de alerta", body: "Algunas señales merecen atención: usar un crédito para devolver otro, estar en descubierto cada mes, pagar gastos corrientes a crédito, acumular varios pagos fraccionados, dejar de abrir el correo del banco. La tasa de endeudamiento, parte de los ingresos dedicada a las devoluciones, mide la carga. Cuanto más alta es, menos imprevistos puede absorber el presupuesto." },
      { heading: "El procedimiento de sobreendeudamiento", body: "En Francia, una persona que ya no puede hacer frente a sus deudas no profesionales puede presentar un expediente de sobreendeudamiento ante el Banco de Francia. La presentación es gratuita y no requiere intermediario. Una comisión estudia la situación y puede proponer un aplazamiento, una rebaja de tipos o, en los casos más graves, una cancelación parcial o total. Conlleva una inscripción en el fichero nacional de incidentes de reembolso (FICP) durante un tiempo limitado." },
    ],
    example: "Ejemplo ficticio: un hogar ingresa 2.500 € al mes y devuelve 350 € de préstamo del coche, 150 € de crédito revolvente y 100 € de pagos fraccionados. Sus devoluciones representan 600 / 2.500 = 24 % de sus ingresos.",
    keyPoints: [
      "El crédito vinculado está ligado a una compra concreta; el revolvente es una reserva que se reconstituye.",
      "El pago fraccionado también es un crédito.",
      "Devolver un crédito con otro crédito es una señal de alerta.",
      "El expediente de sobreendeudamiento se presenta gratis ante el Banco de Francia.",
    ],
    limits: [
      "El procedimiento depende de la situación. Los empresarios individuales se rigen por normas particulares y pueden tener que recurrir al tribunal competente incluso por deudas personales.",
      "Este curso no sustituye el acompañamiento de un servicio de asesoría presupuestaria o de una asociación especializada.",
    ],
    quiz: [
      { prompt: "El crédito vinculado está:", options: ["Ligado a la compra de un bien concreto", "Una reserva de dinero que se reconstituye", "Un préstamo sin finalidad definida, con cuotas fijas"], explanation: "Financia un bien concreto; si la operación se anula, el crédito también." },
      { prompt: "El pago en varios plazos:", options: ["Nunca se considera un crédito", "También es una forma de crédito", "Está reservado a compras de más de 1.000 €"], explanation: "Fraccionar un pago equivale a pedir prestado, a veces con gastos." },
      { prompt: "¿Cuál es una señal de alerta?", options: ["Tener un fondo de emergencia", "Devolver un préstamo por anticipado", "Devolver un préstamo con otro préstamo"], explanation: "Financiar una deuda con otra deuda suele indicar una carga excesiva." },
      { prompt: "Presentar un expediente de sobreendeudamiento ante el Banco de Francia es:", options: ["Gratuito y posible sin intermediario", "De pago, con gastos de expediente", "Posible solo a través de un abogado"], explanation: "La presentación es gratuita y puede hacerse sin intermediario." },
      { prompt: "En el ejemplo, la tasa de endeudamiento del hogar es de:", options: ["14 %", "24 %", "30 %"], explanation: "600 € de devoluciones / 2.500 € de ingresos = 24 %." },
    ],
  },
  8: {
    title: "Las nociones del préstamo hipotecario",
    objective: "Conocer las nociones clave de un préstamo para vivienda: aportación, plazo, tipo fijo o variable, seguro del préstamo y tasa de esfuerzo.",
    sections: [
      { heading: "Aportación, plazo y tipo", body: "La aportación personal es la parte del proyecto financiada sin préstamo; suele cubrir al menos los gastos de notaría y de garantía. Un préstamo hipotecario se extiende con frecuencia de 15 a 25 años. El tipo puede ser fijo (igual durante todo el plazo) o variable (revisado según un índice, a veces con techo). Un tipo fijo da visibilidad; uno variable puede bajar o subir." },
      { heading: "La tasa de esfuerzo", body: "La tasa de esfuerzo relaciona todas las cuotas de préstamos, seguro incluido, con los ingresos netos antes de impuestos. En Francia, una recomendación del Alto Consejo de Estabilidad Financiera (HCSF), hoy vinculante para los bancos, fija un máximo del 35 % y un plazo máximo de 25 años, con excepciones limitadas. Los bancos también examinan el margen disponible tras pagar las cuotas." },
      { heading: "El seguro del préstamo y otros gastos", body: "El seguro del préstamo cubre la devolución en caso de fallecimiento, invalidez o a veces incapacidad. Puede representar una parte importante del coste total. Se puede elegir un seguro distinto al del banco si las garantías son equivalentes, y cambiarlo durante el préstamo. A esto se suman los gastos de apertura, de garantía (hipoteca o aval) y, en la compra, los gastos de notaría." },
    ],
    example: "Ejemplo ficticio: una pareja ingresa 4.000 € netos al mes. Con un techo del 35 %, la cuota total (seguro incluido) de todos sus préstamos en principio no puede superar 1.400 €. Si ya devuelve 200 € del préstamo del coche, quedan 1.200 € para un préstamo hipotecario.",
    keyPoints: [
      "La aportación suele cubrir al menos los gastos de notaría y de garantía.",
      "Tipo fijo: visibilidad; tipo variable: puede evolucionar en ambos sentidos.",
      "La tasa de esfuerzo, seguro incluido, está en principio limitada al 35 % en Francia.",
      "El seguro del préstamo puede contratarse fuera del banco, con garantías equivalentes.",
    ],
    limits: [
      "Las reglas de concesión cambian y cada banco aplica sus propios criterios; deben comprobarse en el momento del proyecto.",
      "Este curso no dice si conviene más comprar o alquilar: depende de cada situación.",
    ],
    quiz: [
      { prompt: "Un tipo fijo significa que:", options: ["El tipo sigue igual durante todo el préstamo", "El tipo se revisa cada año según un índice", "El tipo sigue la inflación, hasta un techo"], explanation: "El tipo fijo no cambia, lo que da visibilidad sobre las cuotas." },
      { prompt: "El techo de tasa de esfuerzo recomendado por el HCSF es:", options: ["33 %, sin seguro", "35 %, seguro incluido", "40 %, seguro incluido"], explanation: "El 35 % de los ingresos, seguro del préstamo incluido, con excepciones limitadas." },
      { prompt: "El seguro del préstamo:", options: ["Debe contratarse obligatoriamente con el banco prestamista", "Ya no puede cambiarse tras la firma", "Puede elegirse fuera, con garantías equivalentes"], explanation: "Se puede contratar otro seguro si las garantías son equivalentes." },
      { prompt: "Un tipo variable puede:", options: ["Solo bajar", "Bajar o subir", "Solo subir"], explanation: "Evoluciona según un índice de referencia, a veces con techo." },
      { prompt: "En el ejemplo, ¿qué cuota queda disponible para el préstamo hipotecario?", options: ["1.200 €", "1.400 €", "1.600 €"], explanation: "El 35 % de 4.000 € = 1.400 €, menos 200 € del préstamo del coche en curso." },
    ],
  },
  9: {
    title: "Libretas, depósitos a plazo y ahorro disponible",
    objective: "Distinguir las libretas reguladas, las libretas bancarias y los depósitos a plazo, y entender lo que tienen en común.",
    sections: [
      { heading: "Las libretas reguladas", body: "El Livret A, el LDDS (libreta de desarrollo sostenible y solidario) y el LEP (libreta de ahorro popular) están regulados por el Estado: tipo fijado por los poderes públicos, techo de depósito, intereses exentos de impuestos y de cotizaciones sociales. El LEP está reservado a personas cuyos ingresos fiscales no superan un umbral y suele ofrecer un tipo más alto. Cada titular solo puede tener una libreta de cada tipo." },
      { heading: "Libretas bancarias y depósitos a plazo", body: "Las libretas bancarias tienen un tipo fijado libremente por cada banco, a veces alto durante un periodo promocional y luego más bajo. Sus intereses tributan. El depósito a plazo inmoviliza una cantidad durante un tiempo definido a cambio de un tipo conocido de antemano; la retirada anticipada suele penalizarse. Estos productos conservan el capital nominal y están cubiertos por la garantía de depósitos." },
      { heading: "Lo que aportan y lo que no", body: "Estos productos protegen el capital nominal y siguen disponibles (salvo el depósito a plazo). A cambio, su rentabilidad es modesta y puede ser inferior a la inflación, lo que reduce el poder adquisitivo del ahorro en algunos periodos. Por naturaleza se adaptan a las necesidades a corto plazo y al fondo de emergencia, menos a un objetivo lejano para el que pueden estudiarse otros productos, más arriesgados." },
    ],
    example: "Ejemplo ficticio: una libreta bancaria ofrece un 4 % durante tres meses y luego un 1,5 % el resto del año. Sobre 10.000 €, los intereses brutos del año son de unos 100 € (tres meses al 4 %) + 112 € (nueve meses al 1,5 %) = 212 €, es decir, un tipo medio de alrededor del 2,1 % antes de impuestos.",
    keyPoints: [
      "Libretas reguladas: tipo fijado por el Estado, techo, intereses exentos.",
      "El LEP está sujeto a una condición de ingresos.",
      "Los tipos promocionales de las libretas bancarias son temporales y sus intereses tributan.",
      "El depósito a plazo ofrece un tipo conocido a cambio de inmovilizar la cantidad.",
    ],
    limits: [
      "Tipos y techos cambian: deben comprobarse en service-public.gouv.fr en el momento de la lectura.",
      "Una rentabilidad inferior a la inflación reduce el poder adquisitivo del ahorro.",
    ],
    quiz: [
      { prompt: "El tipo del Livret A lo fijan:", options: ["Por los poderes públicos", "Libremente por cada banco", "Por el Banco Central Europeo"], explanation: "El tipo de las libretas reguladas lo fijan los poderes públicos." },
      { prompt: "El LEP está:", options: ["Abierto a todos, sin ninguna condición", "Sujeto a una condición de ingresos", "Reservado a personas menores de 26 años"], explanation: "El LEP está sujeto a una condición de ingresos." },
      { prompt: "Los intereses de una libreta bancaria no regulada están:", options: ["Exentos, como los del Livret A", "Sujetos solo a cotizaciones sociales", "Sujetos a impuestos"], explanation: "A diferencia de las libretas reguladas, sus intereses tributan." },
      { prompt: "El depósito a plazo se caracteriza por:", options: ["Un tipo conocido a cambio de inmovilizar la cantidad", "Disponibilidad total y un tipo promocional", "Un valor que cambia cada día en bolsa"], explanation: "La cantidad queda inmovilizada un tiempo definido; la retirada anticipada suele penalizarse." },
      { prompt: "En el ejemplo, ¿por qué el tipo medio es de alrededor del 2,1 % y no del 4 %?", options: ["Porque se descuenta la inflación del tipo", "Porque el tipo del 4 % solo dura tres meses", "Porque los intereses se pagan cada trimestre"], explanation: "El 4 % solo se aplica tres meses; el resto del año se remunera al 1,5 %." },
    ],
  },
  10: {
    title: "El seguro de vida francés: fondo en euros y unidades de cuenta",
    objective: "Entender el funcionamiento de un contrato de assurance vie, sus dos grandes familias de soportes y sus gastos.",
    sections: [
      { heading: "Un contrato, no una inversión única", body: "La assurance vie es un contrato en el que el ahorrador aporta cantidades que se invierten en uno o varios soportes. El dinero sigue disponible: un rescate es posible en cualquier momento, sujeto a las condiciones aplicables; en Francia, el pago tras una solicitud de rescate puede tardar hasta dos meses. El contrato permite además designar beneficiarios que recibirán el capital en caso de fallecimiento, con un marco fiscal particular." },
      { heading: "Fondo en euros y unidades de cuenta", body: "El fondo en euros protege en general el capital aportado, neto de gastos: la aseguradora se compromete sobre su valor, y en la mayoría de contratos los intereses de cada año quedan definitivamente adquiridos. Su rentabilidad se conoce cada año, a posteriori. Las unidades de cuenta (fondos de acciones, de bonos, inmobiliarios, ETF) no ofrecen ninguna protección del capital: su valor sube y baja con los mercados. Muchos contratos combinan ambos." },
      { heading: "Gastos y fiscalidad", body: "Los gastos que conviene examinar son los gastos sobre aportaciones, los gastos de gestión anuales del contrato, los gastos propios de cada unidad de cuenta y los posibles gastos de traspaso. Con el tiempo, unas décimas de punto de diferencia pesan mucho. La fiscalidad de las ganancias es más favorable tras ocho años de contrato. El FGAP puede intervenir si quiebra una aseguradora cubierta, normalmente hasta 70.000 € por asegurado, tomador o beneficiario y aseguradora. No protege frente a pérdidas de mercado." },
    ],
    example: "Ejemplo ficticio: se aportan 20.000 €, un 70 % al fondo en euros y un 30 % a una unidad de cuenta de acciones. Si las acciones bajan un 20 % el mismo año y el fondo en euros da un 2,5 % neto, el contrato vale unos 14.350 + 4.800 = 19.150 €.",
    keyPoints: [
      "La assurance vie es un contrato; el dinero sigue disponible mediante rescate.",
      "Fondo en euros: alcance de la protección del capital y gastos según el contrato.",
      "Unidades de cuenta: ninguna protección del capital, valor variable.",
      "La fiscalidad de las ganancias es más favorable tras ocho años.",
    ],
    limits: [
      "La rentabilidad pasada de un fondo en euros no dice nada de la futura.",
      "Las reglas fiscales cambian; deben comprobarse en impots.gouv.fr o con un profesional.",
    ],
    quiz: [
      { prompt: "Retirar dinero de una assurance vie se llama:", options: ["Un traspaso", "Un rescate", "Una aportación"], explanation: "La retirada se llama rescate y es posible en cualquier momento." },
      { prompt: "En el fondo en euros:", options: ["El contrato ofrece protección del capital cuyo alcance puede variar", "El capital sigue las variaciones de la bolsa", "La rentabilidad está fijada para toda la duración"], explanation: "La aseguradora se compromete sobre el valor del capital, neto de gastos." },
      { prompt: "Las unidades de cuenta:", options: ["Están protegidas por la aseguradora, como el fondo en euros", "Tienen una rentabilidad conocida de antemano cada año", "Pueden perder valor"], explanation: "Su valor sigue a los mercados, al alza y a la baja." },
      { prompt: "La fiscalidad de las ganancias de una assurance vie es más favorable tras:", options: ["4 años", "8 años", "12 años"], explanation: "El umbral de ocho años de contrato es la referencia clave." },
      { prompt: "En el ejemplo, ¿por qué el contrato vale menos de 20.000 €?", options: ["La caída de las acciones supera la ganancia del fondo en euros", "El fondo en euros perdió valor este año", "Los gastos de entrada cobrados al suscribir absorbieron 850 €"], explanation: "6.000 € en acciones pierden 1.200 €; 14.000 € en euros ganan 350 €: 19.150 € en total." },
    ],
  },
  11: {
    title: "Rentabilidad, riesgo y horizonte de inversión",
    objective: "Entender la relación entre rentabilidad esperada y riesgo, y el papel del horizonte en la elección de un producto.",
    sections: [
      { heading: "Rentabilidad y riesgo van de la mano", body: "En finanzas, una rentabilidad potencialmente mayor va acompañada de un riesgo mayor: variaciones de valor, posibilidad de pérdida, periodo de inmovilización. Una inversión que promete a la vez rentabilidad alta, riesgo nulo y disponibilidad inmediata debe despertar desconfianza. Este triángulo rentabilidad, riesgo y disponibilidad ayuda a situar cualquier producto: en general no se puede obtener el máximo en los tres lados a la vez." },
      { heading: "El papel del horizonte", body: "El horizonte es el tiempo durante el que el dinero puede seguir invertido sin necesitarlo. Con un horizonte corto, una caída temporal puede obligar a deshacer la inversión con pérdida. Con uno largo, las variaciones tienen más tiempo para compensarse, aunque no está asegurado. Históricamente, las acciones han atravesado caídas de varios años. Asociar cada proyecto a su horizonte (menos de 2 años, de 2 a 8 años, más de 8 años) aclara la reflexión." },
      { heading: "Medir el riesgo", body: "La volatilidad mide la amplitud de las variaciones de una inversión. La pérdida máxima histórica (caída entre un máximo y el mínimo siguiente) da una idea concreta de los episodios difíciles. En los documentos regulados europeos, el indicador resumido de riesgo clasifica los productos de 1 (riesgo más bajo) a 7 (riesgo más alto). Estas medidas describen el pasado y no predicen el futuro." },
    ],
    example: "Ejemplo ficticio: una inversión pasa de 10.000 € a 6.500 € durante una crisis y luego se recupera. Su pérdida máxima es del 35 %. Para volver a 10.000 €, debe subir después alrededor de un 54 % (3.500 / 6.500).",
    keyPoints: [
      "Una rentabilidad potencial mayor va con un riesgo mayor.",
      "Rentabilidad, riesgo y disponibilidad no pueden maximizarse juntos.",
      "El horizonte de cada proyecto orienta el tipo de producto que puede considerarse.",
      "Tras una pérdida del 35 %, hace falta alrededor de un +54 % para volver al punto de partida.",
    ],
    limits: [
      "Un horizonte largo no elimina el riesgo de pérdida.",
      "Las medidas de riesgo se calculan sobre el pasado y no aseguran nada para el futuro.",
    ],
    quiz: [
      { prompt: "Una inversión que promete rentabilidad alta, riesgo nulo y disponibilidad inmediata:", options: ["Debe despertar desconfianza", "Corresponde a una libreta regulada", "Está reservada a inversores experimentados"], explanation: "En general no se pueden reunir las tres cosas; esa promesa es una señal de alerta." },
      { prompt: "El horizonte de inversión es:", options: ["La duración máxima permitida para una inversión", "El tiempo que el dinero puede seguir invertido", "La fecha en que la inversión estará más alta"], explanation: "Es el tiempo durante el que se puede prescindir de esa cantidad." },
      { prompt: "El indicador resumido de riesgo europeo va de:", options: ["0 a 10", "1 a 5", "1 a 7"], explanation: "Clasifica los productos de 1 (riesgo más bajo) a 7 (riesgo más alto)." },
      { prompt: "Tras una caída del 50 %, ¿qué subida hace falta para volver al inicio?", options: ["+50 %", "+100 %", "+75 %"], explanation: "De 100 a 50, hay que duplicar (+100 %) para volver a 100." },
      { prompt: "Un horizonte largo:", options: ["Elimina el riesgo de pérdida a partir de diez años de inversión", "Da más tiempo a las variaciones, sin certeza", "Hace que el dinero invertido esté disponible antes"], explanation: "Da tiempo, pero ninguna recuperación está asegurada." },
    ],
  },
  12: {
    title: "Diversificación y asignación",
    objective: "Entender qué es la diversificación, qué reduce y qué no, y la noción de asignación.",
    sections: [
      { heading: "No concentrarlo todo", body: "Diversificar es repartir el ahorro entre varias inversiones cuyas variaciones no siempre van en el mismo sentido. La quiebra de una empresa pesa poco si solo representa una pequeña parte del conjunto. Así, la diversificación reduce el riesgo propio de un emisor, un sector o un país. No elimina el riesgo de mercado: en una crisis general, la mayoría de los activos de riesgo bajan juntos." },
      { heading: "Los ejes de diversificación", body: "Se puede diversificar según varios ejes: clases de activos (monetario, bonos, acciones, inmobiliario), zonas geográficas, sectores, divisas y tiempo. Invertir mediante aportaciones periódicas, en lugar de una sola vez, reparte el precio de entrada: es lo que se llama aportaciones programadas. No asegura un mejor resultado, pero reduce el impacto de elegir un momento concreto." },
      { heading: "Asignación y reequilibrio", body: "La asignación es el reparto elegido entre las grandes clases de activos, por ejemplo una parte segura y otra expuesta a los mercados. Con el tiempo, las diferencias de rentabilidad la deforman: la parte que ha subido pesa más. El reequilibrio consiste en volver periódicamente al reparto inicial. La asignación depende del horizonte, la tolerancia a las pérdidas y los proyectos de cada persona." },
    ],
    example: "Ejemplo ficticio: una asignación inicial del 60 % en un fondo seguro y del 40 % en un fondo de acciones, sobre 10.000 €. Tras un año en que las acciones suben un 25 % y el fondo seguro un 2 %, el reparto pasa a ser de un 55 % / 45 % aproximadamente (6.120 € y 5.000 €).",
    keyPoints: [
      "La diversificación reduce el riesgo propio de un emisor, un sector o un país.",
      "No elimina el riesgo de mercado.",
      "Las aportaciones programadas reparten el precio de entrada en el tiempo.",
      "El reequilibrio devuelve la asignación al reparto elegido.",
    ],
    limits: [
      "Tener muchos productos no es necesariamente estar diversificado si contienen los mismos títulos.",
      "Ninguna asignación sirve para todos; este curso no recomienda ninguna.",
    ],
    quiz: [
      { prompt: "La diversificación reduce principalmente:", options: ["El riesgo propio de un emisor o un sector", "El riesgo de mercado en su conjunto, en una crisis", "Los gastos cobrados cada año sobre las inversiones"], explanation: "Limita el impacto de una quiebra aislada, no el riesgo de mercado global." },
      { prompt: "En una crisis general:", options: ["Acciones y bonos siempre bajan juntos", "La mayoría de los activos de riesgo pueden bajar juntos", "Una cartera diversificada no puede bajar"], explanation: "El riesgo de mercado afecta a una gran parte de los activos a la vez." },
      { prompt: "Las aportaciones programadas permiten:", options: ["Obtener el precio más bajo del año", "Evitar las caídas del mercado", "Repartir el precio de entrada en el tiempo"], explanation: "Reducen el impacto de elegir un momento concreto, sin asegurar el resultado." },
      { prompt: "El reequilibrio consiste en:", options: ["Volver al reparto elegido", "Aumentar la parte que más subió", "Cambiar de asignación cada año"], explanation: "Corrige la deformación de la asignación causada por las diferencias de rentabilidad." },
      { prompt: "Tener cinco fondos que contienen las mismas acciones es:", options: ["Una diversificación máxima", "Una diversificación limitada", "Una diversificación geográfica"], explanation: "Si contienen los mismos títulos, el riesgo sigue concentrado." },
    ],
  },
};
