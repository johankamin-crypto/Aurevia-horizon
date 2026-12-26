/** Intensive programme — English, lessons 1 to 12 (same order and answers as French). */
import type { LessonTranslation } from "../types.ts";

export const EN_A: Record<number, LessonTranslation> = {
  1: {
    title: "Taking stock of your financial situation",
    objective: "Learn to draw up a simple overview: what comes in, what goes out, what you own and what you owe.",
    sections: [
      { heading: "Flows: income and spending", body: "Flows describe the money moving each month. Coming in: net salary, self-employed income, benefits, pensions, rent received. Going out: housing, food, transport, subscriptions, loan repayments, leisure. Looking at three months of bank statements gives a truer picture than a single month, because some expenses come back irregularly (annual insurance, taxes, gifts, repairs)." },
      { heading: "Net worth: what you own and what you owe", body: "Net worth is a snapshot at a given moment. Assets are what you own: current and savings accounts, invested savings, a vehicle, possibly a home. Liabilities are what you owe: outstanding loan capital, debts to relatives, overdraft. The difference between the two is net worth. It can be negative early in working life, for example after a student or car loan." },
      { heading: "Disposable income and savings capacity", body: "What is left to live on is the amount remaining once fixed costs are paid (housing, loans, insurance, energy). Savings capacity is the share of income that is not spent in an average month. These two indicators underpin every later decision: building a reserve, repaying a debt or investing a sum. They change over life (new job, birth, moving house)." },
    ],
    example: "Fictional example: Awa earns €1,900 net per month. Her fixed costs come to €1,050 (rent €700, car loan €180, insurance and energy €170). She has €850 left to live on. Her average variable spending over three months is €700, so her average savings capacity is about €150 a month.",
    keyPoints: [
      "Flows (income and spending) are measured over several months to smooth out irregular costs.",
      "Net worth is what you own minus what you owe.",
      "What is left to live on is what remains after fixed costs.",
      "Savings capacity is the basis for any saving or investing decision.",
    ],
    limits: [
      "This overview is self-reported: its quality depends on the accuracy of the figures noted down.",
      "It does not say what to do with available savings: that depends on each person's situation and goals.",
    ],
    quiz: [
      { prompt: "Why look at several months of spending rather than one?", options: ["Some expenses only come up once or twice a year", "A single month's statement is often incomplete at the bank", "Income varies more than spending from one month to the next"], explanation: "Annual insurance or a repair can distort a single month; three months give a truer average." },
      { prompt: "Net worth is:", options: ["Total income received over a year", "What you own minus what you owe", "The average current-account balance over the year"], explanation: "Assets (what you own) minus liabilities (what you owe): that is net worth." },
      { prompt: "What is left to live on is calculated:", options: ["After leisure and food spending", "Before paying rent and loans", "After fixed costs"], explanation: "It is what remains once fixed costs are paid: housing, loans, insurance, energy." },
      { prompt: "Can net worth be negative?", options: ["Yes, if debts exceed what you own", "No, it is always at least zero", "Only for a business, not for a household"], explanation: "It is common early in working life, for example after a student or car loan." },
      { prompt: "In Awa's example, where does the €150 savings capacity come from?", options: ["Net salary minus all of her fixed costs", "What is left to live on minus variable spending", "Net salary minus variable spending"], explanation: "€850 left to live on minus €700 average variable spending: about €150 a month." },
    ],
  },
  2: {
    title: "Building and tracking a budget",
    objective: "Know the main budgeting methods and understand how to keep one going over time.",
    sections: [
      { heading: "Three common methods", body: "The percentage method splits net income into broad blocks, for example one share for essential needs, one for wants and one for savings; the often-quoted \"50/30/20\" rule is only a benchmark, not a standard. The envelope method assigns a fixed amount to each category and stops when the envelope is empty. Zero-based budgeting gives every euro a specific use until the planned balance is zero." },
      { heading: "Fixed, variable, occasional", body: "Sorting expenses into three families makes tracking easier. Fixed expenses come back every month for a known amount (rent, subscriptions). Variable expenses change from month to month (groceries, fuel). Occasional expenses arrive once or twice a year (holidays, back to school, taxes): dividing them by twelve and setting that aside monthly stops them from unbalancing a single month." },
      { heading: "Tracking without burning out", body: "A useful budget is one that is kept. A quick weekly check, then a monthly review, is often enough. Banking apps categorise transactions automatically, with mistakes worth correcting. A spreadsheet remains a simple, free option. A gap between planned and actual is not a failure: it shows real spending and helps adjust the next budget." },
    ],
    example: "Fictional example: Karim pays €480 for car and home insurance once a year and about €600 on gifts in December. Setting aside (480 + 600) / 12 = €90 a month in a savings account avoids a December deficit.",
    keyPoints: [
      "Percentages such as 50/30/20 are benchmarks, not universal rules.",
      "The envelope method caps each spending category.",
      "Occasional expenses are provisioned by dividing their annual cost by twelve.",
      "The gap between planned and actual is for adjusting, not judging.",
    ],
    limits: [
      "No method suits everyone: irregular income, a large family or an expensive area change the proportions.",
      "Banks' automatic categorisation can be wrong and should be checked.",
    ],
    quiz: [
      { prompt: "The \"50/30/20\" rule is:", options: ["A rule set by the Banque de France", "An indicative benchmark for splitting income", "A spending ceiling imposed by banks"], explanation: "It is an often-quoted benchmark to adapt to your situation; it is neither a standard nor a law." },
      { prompt: "With the envelope method:", options: ["Each category gets a maximum amount set in advance", "Spending is recorded afterwards, with no cap at all", "Every euro gets a use until the planned balance is zero"], explanation: "Each category gets an amount; when the envelope is empty, the category is used up for the month." },
      { prompt: "How do you fit a €600 annual expense into a monthly budget?", options: ["Pay it when it falls due, without preparing", "Spread it over the following three months", "Set aside €50 each month"], explanation: "€600 / 12 = €50 put aside each month, so the month of payment is not unbalanced." },
      { prompt: "Fuel is usually a:", options: ["Fixed expense", "Variable expense", "Occasional expense"], explanation: "Its amount changes from month to month with journeys and prices." },
      { prompt: "A gap between the planned and actual budget means:", options: ["That the chosen budgeting method is unsuitable", "That the budget must be rebuilt from scratch", "Information for adjusting what comes next"], explanation: "The gap shows actual spending; it is used to correct forecasts." },
    ],
  },
  3: {
    title: "The emergency fund",
    objective: "Understand the role of an available reserve, the benchmarks for sizing it and where it is usually kept.",
    sections: [
      { heading: "What is it for?", body: "An emergency fund is a reserve for the unexpected: a car breakdown, medical costs, loss of income, an urgent repair. Without it, the unexpected is often paid for with an overdraft or a loan, which cost interest. It is not meant to earn much: its main quality is being available immediately and not losing nominal value at the moment it is needed." },
      { heading: "How much?", body: "The often-quoted benchmark is three to six months of everyday spending. It adjusts to the situation: irregular income, insecure employment, dependent children or an essential vehicle argue for a larger reserve; a stable job and two incomes in the household may allow a smaller one. It is built up gradually, through regular deposits, rather than all at once." },
      { heading: "Where is it kept?", body: "In France it is often held in regulated savings accounts (Livret A, LDDS, and LEP subject to income conditions): capital available at any time, interest exempt from income tax and social charges, rate set by the public authorities. If a bank fails, eligible deposits are generally covered up to €100,000 per client per institution. Livret A, LDDS and LEP have a separate State guarantee administered by the FGDR. These guarantees do not cover market losses. Invested in the stock market, this reserve could fall just when it is needed." },
    ],
    example: "Fictional example: Léa's everyday spending is €1,400 a month. A reserve of three to six months means €4,200 to €8,400. By saving €200 a month, she reaches the bottom of the range in 21 months.",
    keyPoints: [
      "An emergency fund pays for the unexpected without borrowing.",
      "The usual benchmark is three to six months of spending, adjusted to the situation.",
      "Its main quality is availability, not return.",
      "Eligible bank deposits and Livret A, LDDS and LEP have separate guarantees in France.",
    ],
    limits: [
      "The rate on regulated accounts changes: it can be lower than inflation in some periods.",
      "The right amount depends on each person's situation; the three-to-six-month benchmark is not a rule.",
    ],
    quiz: [
      { prompt: "The main quality of an emergency fund is:", options: ["A return above inflation", "Immediate availability", "A tax advantage on deposit"], explanation: "It must be usable straight away, with no loss of nominal value." },
      { prompt: "The benchmark often quoted for its size is:", options: ["Three to six months of everyday spending", "At least twelve months of net salary", "One month of everyday spending, no more"], explanation: "Three to six months of spending, to be adapted: irregular income or family responsibilities may justify more." },
      { prompt: "Why avoid keeping this reserve in shares?", options: ["Shares cannot be sold quickly", "Gains on shares are taxed every year", "A fall may happen just when the money is needed"], explanation: "Share prices vary; the unexpected may arrive during a downturn." },
      { prompt: "Up to what amount are bank deposits covered by the FGDR?", options: ["€70,000 per depositor per bank", "€100,000 per depositor per bank", "€100,000 per depositor across all banks"], explanation: "The deposit guarantee covers up to €100,000 per depositor per institution." },
      { prompt: "Interest on a Livret A is:", options: ["Exempt from income tax and social charges", "Subject to social charges only, with no income tax", "Subject to the single flat-rate levy"], explanation: "The Livret A is exempt from income tax and social charges." },
    ],
  },
  4: {
    title: "Inflation and purchasing power",
    objective: "Understand what inflation measures, its effect on savings and the difference between nominal and real return.",
    sections: [
      { heading: "What inflation measures", body: "Inflation is a general and lasting rise in prices. In France, INSEE measures it with the consumer price index, calculated from a representative basket of goods and services. Inflation of 3% over a year means that, on average, the basket costs 3% more than a year earlier. Each household experiences slightly different inflation depending on what it consumes (rent, energy, food, transport)." },
      { heading: "Nominal and real", body: "The nominal return is an investment's stated rate. The real return takes inflation out: roughly, real return ≈ nominal return − inflation. A savings account at 2% when inflation is 3% reduces the purchasing power of savings by about 1% a year, even though the amount in euros goes up. Conversely, low inflation makes a modest return more attractive in real terms." },
      { heading: "Effects on debts and income", body: "Inflation does not only have negative effects. For a fixed-rate borrower, it lightens the real weight of repayments if income rises. For a saver, it erodes the value of money that earns nothing. Salaries, pensions and rents may be indexed, but often with a delay or only partly. Understanding these mechanisms helps read stated rates with perspective." },
    ],
    example: "Fictional example: €10,000 invested at 2% becomes €10,200 after a year. If prices have risen by 3%, you would need €10,300 to buy the same basket as at the start: the purchasing power of these savings has fallen by about 1%.",
    keyPoints: [
      "Inflation is the general rise in prices, measured in France by INSEE.",
      "Real return ≈ nominal return − inflation.",
      "An amount that rises in euros can still lose purchasing power.",
      "For a fixed-rate borrower, inflation can lighten the real weight of the debt.",
    ],
    limits: [
      "The formula real ≈ nominal − inflation is an approximation, valid for low rates.",
      "Past inflation does not tell you future inflation.",
    ],
    quiz: [
      { prompt: "In France, inflation is mainly measured by:", options: ["The European Central Bank alone", "INSEE, through the price index", "The Banque de France, through the usury rate"], explanation: "INSEE calculates the consumer price index from a representative basket." },
      { prompt: "An investment at 2% with inflation at 3% gives a real return of about:", options: ["−1%", "+1%", "+2%"], explanation: "2% − 3% ≈ −1%: purchasing power falls." },
      { prompt: "The nominal return is:", options: ["The return after inflation", "The investment's stated rate", "The return after tax"], explanation: "It is the stated rate, before taking inflation into account." },
      { prompt: "For a fixed-rate borrower whose income keeps pace with prices, inflation:", options: ["Increases their repayments in euros", "Reduces the outstanding capital", "Lightens the real weight of repayments"], explanation: "Repayments stay the same in euros while income rises." },
      { prompt: "Does last year's inflation tell you next year's?", options: ["Yes, it repeats from one year to the next", "No, it can change", "Yes, it is set each year by the State"], explanation: "Inflation depends on many factors and varies over time." },
    ],
  },
  5: {
    title: "Understanding a loan: rate, APR and total cost",
    objective: "Learn to read a loan offer: capital, term, nominal rate, APR (TAEG), monthly payment and total cost.",
    sections: [
      { heading: "The parts of a loan", body: "A loan combines borrowed capital, a term and an interest rate. The monthly payment repays both part of the capital and the interest. In a standard amortising loan, with fixed rate and constant payments, the interest share is higher at the beginning than at the end, and the capital share grows as the debt is repaid. The amortisation schedule, provided with the offer, shows this split payment by payment." },
      { heading: "Nominal rate and APR", body: "The nominal rate is used to calculate interest. The APR (TAEG in France, the annual percentage rate of charge) is more complete: it includes interest, arrangement fees, guarantee fees and insurance when required. It is the legal indicator for comparing offers. It cannot exceed the usury rate, a ceiling regularly published by the Banque de France according to the type and term of the loan." },
      { heading: "Term and total cost", body: "Extending the term lowers the monthly payment but raises the total cost, because interest runs for longer. The total cost of credit is everything paid on top of the capital. Comparing two offers on the monthly payment alone can therefore be misleading. The general withdrawal period for consumer credit is 14 calendar days; the reform of 20 November 2026 notably provides extensions where mandatory information is missing." },
    ],
    example: "Fictional example: for €10,000 borrowed at 6% (nominal rate, no fees or insurance, monthly rate of 0.5%; effective annual rate around 6.17%), the monthly payment is about €304 over 3 years (total cost ≈ €950) and about €193 over 5 years (total cost ≈ €1,600). The monthly payment falls, the total cost rises.",
    keyPoints: [
      "The monthly payment repays capital and interest; at fixed rate, the interest share decreases over time.",
      "The APR includes interest, fees and required insurance: it is the figure used to compare.",
      "The usury rate caps the permitted APR.",
      "A longer term lowers the monthly payment but raises the total cost.",
    ],
    limits: [
      "The example's amounts are rounded and fictional; only the loan offer is binding.",
      "This lesson does not say whether a loan suits a given situation.",
    ],
    quiz: [
      { prompt: "Which indicator is used to compare loan offers?", options: ["The nominal rate", "The APR (TAEG)", "The monthly payment amount"], explanation: "The APR includes interest, fees and required insurance: it is the legal comparison indicator." },
      { prompt: "Extending a loan's term, at the same rate:", options: ["Lowers the payment and raises the total cost", "Lowers both the payment and the total cost", "Raises both the payment and the total cost"], explanation: "Interest runs for longer: each payment is smaller but the total paid rises." },
      { prompt: "The usury rate is:", options: ["The minimum rate a bank must offer", "The average loan rate for the quarter", "The legal ceiling on the APR"], explanation: "It is published by the Banque de France and a loan cannot exceed it." },
      { prompt: "With a fixed-rate loan and constant payments, which share is higher at the beginning than at the end?", options: ["Capital", "Interest", "Arrangement fees"], explanation: "The interest share is high at first, then falls in favour of capital." },
      { prompt: "The general withdrawal period for consumer credit is:", options: ["14 days", "7 days", "30 days"], explanation: "In general, 14 calendar days; exceptions and extensions apply in certain circumstances." },
    ],
  },
  6: {
    title: "Compound interest, for savings and for debt",
    objective: "Understand how interest itself earns interest, and why this works in both directions.",
    sections: [
      { heading: "The mechanism", body: "With simple interest, only the starting capital earns. With compound interest, the interest earned is added to the capital and in turn earns interest. The gap between the two looks small at first, then widens over time. The decisive factor is time: the longer the period, the stronger the compounding effect, at the same rate." },
      { heading: "The rule of 72", body: "The rule of 72 gives a rough idea of how long it takes to double a sum: 72 divided by the annual rate. At 4% a year it takes about 18 years; at 6%, about 12 years. It is a handy approximation, not an exact calculation. It assumes a constant rate and reinvested interest, which is not the case for investments whose value varies." },
      { heading: "The flip side: debt", body: "The same mechanism applies to debt. An overdraft or a revolving credit balance that is not repaid sees interest added to the balance, which earns more interest. With high rates, a debt can grow quickly if repayments barely cover the interest. That is why high-rate debts often weigh more on a budget than savings earn over the same period." },
    ],
    example: "Fictional example: €5,000 at 4% a year, with interest reinvested, grows to about €6,080 after 5 years, €7,400 after 10 years and €10,960 after 20 years. With simple interest, it would be €9,000 after 20 years.",
    keyPoints: [
      "Compound interest also earns on interest already earned.",
      "Time is the factor that most amplifies the effect.",
      "Rule of 72: 72 / rate ≈ number of years to double.",
      "The mechanism also works against the borrower on high-rate debt.",
    ],
    limits: [
      "The calculations assume a constant rate; an investment whose value varies can fall.",
      "Fees, taxes and inflation reduce the real effect of compound interest.",
    ],
    quiz: [
      { prompt: "With compound interest:", options: ["Only the starting capital earns interest", "Interest earned in turn earns interest", "The interest rate automatically rises every year"], explanation: "Interest is added to the capital and in turn earns interest." },
      { prompt: "Under the rule of 72, a sum invested at 6% a year doubles in about:", options: ["6 years", "8 years", "12 years"], explanation: "72 / 6 = 12 years, as an order of magnitude." },
      { prompt: "Which factor most amplifies compound interest?", options: ["The length of time invested", "The size of the first deposit", "How often the account is checked"], explanation: "At the same rate, the longer the period, the stronger the compounding effect." },
      { prompt: "A debt whose repayments barely cover the interest:", options: ["Steadily falls until it disappears", "Can stay high, or even grow", "Is automatically written off after 5 years"], explanation: "If the capital does not fall, interest keeps running on the same or a higher balance." },
      { prompt: "The rule of 72 is:", options: ["An exact calculation for any investment", "A banking rule imposed by law", "A handy approximation"], explanation: "It gives an order of magnitude, assuming a constant rate." },
    ],
  },
  7: {
    title: "Consumer credit and over-indebtedness",
    objective: "Tell the forms of consumer credit apart, spot warning signs and know the over-indebtedness procedure.",
    sections: [
      { heading: "Common forms", body: "A personal loan finances a fixed amount, repaid in equal monthly instalments. A linked loan is tied to a specific purchase (car, appliance): if the sale is cancelled, so is the loan. Revolving credit provides a reserve of money that is replenished as it is repaid; its rates are often higher. Splitting a payment into several instalments is also credit, sometimes with fees." },
      { heading: "Warning signs", body: "Some signs deserve attention: using one loan to repay another, being overdrawn every month, paying everyday expenses on credit, stacking several split payments, no longer opening bank mail. The debt ratio, the share of income spent on repayments, gives a measure of the burden. The higher it is, the less the budget can absorb the unexpected." },
      { heading: "The over-indebtedness procedure", body: "In France, someone who can no longer meet their non-business debts can file an over-indebtedness case with the Banque de France. Filing is free and needs no intermediary. A commission examines the situation and may propose rescheduling, lower rates or, in the most serious cases, partial or total write-off. A registration in the national file of repayment incidents (FICP) follows for a limited time." },
    ],
    example: "Fictional example: a household earns €2,500 a month and repays €350 on a car loan, €150 on revolving credit and €100 in split payments. Its repayments represent 600 / 2,500 = 24% of its income.",
    keyPoints: [
      "A linked loan is tied to a specific purchase; revolving credit is a reserve that replenishes.",
      "Paying in instalments is also credit.",
      "Repaying one loan with another is a warning sign.",
      "An over-indebtedness case is filed free of charge with the Banque de France.",
    ],
    limits: [
      "The exact procedure depends on the situation. Sole traders are subject to special rules and may need to apply to the competent court even for personal debts.",
      "This lesson does not replace support from a budget advice service or a specialist association.",
    ],
    quiz: [
      { prompt: "A linked loan is:", options: ["Tied to the purchase of a specific item", "A reserve of money that replenishes", "A loan with no set purpose and fixed payments"], explanation: "It finances a specific item; if the sale is cancelled, so is the loan." },
      { prompt: "Paying in several instalments:", options: ["Is never considered credit", "Is also a form of credit", "Is limited to purchases over €1,000"], explanation: "Splitting a payment amounts to borrowing, sometimes with fees." },
      { prompt: "Which is a warning sign?", options: ["Having an emergency fund", "Repaying a loan early", "Repaying one loan with another"], explanation: "Financing one debt with another often shows an excessive burden." },
      { prompt: "Filing an over-indebtedness case with the Banque de France is:", options: ["Free and possible without an intermediary", "Paid, with a filing fee to settle", "Possible only through a lawyer"], explanation: "Filing is free and can be done without an intermediary." },
      { prompt: "In the example, the household's debt ratio is:", options: ["14%", "24%", "30%"], explanation: "€600 of repayments / €2,500 of income = 24%." },
    ],
  },
  8: {
    title: "Mortgage basics",
    objective: "Know the key notions of a home loan: deposit, term, fixed or variable rate, borrower insurance and debt-to-income ratio.",
    sections: [
      { heading: "Deposit, term and rate", body: "The personal deposit is the part of the project financed without borrowing; it often covers at least notary and guarantee fees. A home loan frequently runs 15 to 25 years. The rate can be fixed (the same for the whole term) or variable (revised according to an index, possibly capped). A fixed rate gives visibility; a variable rate can fall as well as rise." },
      { heading: "The debt-to-income ratio", body: "The debt-to-income ratio compares all loan repayments, insurance included, with net income before tax. In France, a recommendation of the High Council for Financial Stability (HCSF), now binding on banks, sets a maximum of 35% and a maximum term of 25 years, with limited exceptions. Lenders also look at the amount left to live on after repayments." },
      { heading: "Borrower insurance and other costs", body: "Borrower insurance covers repayment in case of death, disability or sometimes incapacity. It can be a large part of the total cost. The borrower may choose insurance other than the bank's if the cover is equivalent, and may change it during the loan. On top come arrangement fees, guarantee fees (mortgage or surety) and, when buying, notary fees." },
    ],
    example: "Fictional example: a couple earns €4,000 net a month. With a 35% cap, the total monthly repayments (insurance included) on all their loans in principle cannot exceed €1,400. If they already repay €200 on a car loan, €1,200 remains for a home loan.",
    keyPoints: [
      "The deposit often covers at least notary and guarantee fees.",
      "Fixed rate: visibility; variable rate: can move either way.",
      "The debt-to-income ratio, insurance included, is in principle capped at 35% in France.",
      "Borrower insurance can be taken out elsewhere than the bank, with equivalent cover.",
    ],
    limits: [
      "Lending rules change and each bank applies its own criteria; they should be checked at the time of the project.",
      "This lesson does not say whether buying or renting is better: that depends on each situation.",
    ],
    quiz: [
      { prompt: "A fixed rate means:", options: ["The rate stays the same for the whole loan", "The rate is revised each year according to an index", "The rate follows inflation, up to a cap"], explanation: "A fixed rate does not change, giving visibility on repayments." },
      { prompt: "The debt-to-income cap recommended by the HCSF is:", options: ["33%, excluding insurance", "35%, insurance included", "40%, insurance included"], explanation: "35% of income, borrower insurance included, with limited exceptions." },
      { prompt: "Borrower insurance:", options: ["Must always be taken out with the lending bank itself", "Can no longer be changed after signing", "Can be taken elsewhere, with equivalent cover"], explanation: "Choosing outside insurance is allowed if the cover is equivalent." },
      { prompt: "A variable rate can:", options: ["Only fall", "Fall as well as rise", "Only rise"], explanation: "It moves with a reference index, possibly with a cap." },
      { prompt: "In the example, what monthly amount remains for the home loan?", options: ["€1,200", "€1,400", "€1,600"], explanation: "35% of €4,000 = €1,400, minus the €200 car loan already running." },
    ],
  },
  9: {
    title: "Savings accounts, term deposits and accessible savings",
    objective: "Tell regulated savings accounts, bank savings accounts and term deposits apart, and understand what they have in common.",
    sections: [
      { heading: "Regulated savings accounts", body: "The Livret A, the LDDS (sustainable development savings account) and the LEP (popular savings account) are regulated by the State: rate set by the public authorities, deposit ceiling, interest exempt from income tax and social charges. The LEP is reserved for people whose taxable income is below a threshold and usually pays a higher rate. Each holder can have only one account of each type." },
      { heading: "Bank savings accounts and term deposits", body: "Bank savings accounts have a rate freely set by each bank, sometimes high for a promotional period and then lower. Their interest is taxable. A term deposit locks up a sum for a set period in exchange for a rate known in advance; early withdrawal is often penalised. These products preserve nominal capital and are covered by the deposit guarantee." },
      { heading: "What they offer and what they do not", body: "These products protect nominal capital and remain available (except term deposits). In return, their return is modest and can be below inflation, which reduces the purchasing power of savings in some periods. By nature they suit short-term needs and the emergency fund, less so a distant goal for which other, riskier products may be considered." },
    ],
    example: "Fictional example: a bank savings account pays 4% for three months, then 1.5% for the rest of the year. On €10,000, gross interest for the year is about €100 (three months at 4%) + €112 (nine months at 1.5%) = €212, an average rate of about 2.1% before tax.",
    keyPoints: [
      "Regulated accounts: rate set by the State, ceiling, tax-exempt interest.",
      "The LEP is subject to an income condition.",
      "Promotional rates on bank savings accounts are temporary and their interest is taxable.",
      "A term deposit offers a known rate in exchange for locking up the money.",
    ],
    limits: [
      "Rates and ceilings change: check them on service-public.gouv.fr at the time of reading.",
      "A return below inflation reduces the purchasing power of savings.",
    ],
    quiz: [
      { prompt: "The Livret A rate is set:", options: ["By the public authorities", "Freely by each bank", "By the European Central Bank"], explanation: "The rate on regulated accounts is set by the public authorities." },
      { prompt: "The LEP is:", options: ["Open to everyone, without any conditions", "Subject to an income condition", "Reserved for people under the age of 26"], explanation: "The LEP is subject to an income condition." },
      { prompt: "Interest on a non-regulated bank savings account is:", options: ["Exempt, like those of the Livret A", "Subject to social charges only", "Taxable"], explanation: "Unlike regulated accounts, their interest is taxable." },
      { prompt: "A term deposit is characterised by:", options: ["A known rate in exchange for locking up the money", "Full availability and a promotional rate", "A value that changes daily on the stock market"], explanation: "The money is locked for a set period; early withdrawal is often penalised." },
      { prompt: "In the example, why is the average rate about 2.1% rather than 4%?", options: ["Because inflation is deducted from the rate", "Because the 4% rate only lasts three months", "Because interest is paid every quarter"], explanation: "The 4% rate only applies for three months; the rest of the year earns 1.5%." },
    ],
  },
  10: {
    title: "Life insurance: euro funds and unit-linked funds",
    objective: "Understand how a French life insurance contract (assurance vie) works, its two main families of funds and its fees.",
    sections: [
      { heading: "A contract, not a single investment", body: "Assurance vie is a contract into which the saver pays sums that are invested in one or more funds. The money remains available: a withdrawal (called a surrender, or rachat) is possible at any time, subject to applicable conditions; in France payment after a surrender request may take up to two months. The contract also lets you name beneficiaries who will receive the capital on death, under a specific tax framework." },
      { heading: "Euro funds and unit-linked funds", body: "The euro fund generally protects the capital paid in, net of fees: the insurer commits to its value, and interest earned each year is permanently acquired in most contracts. Its return is known each year, after the fact. Unit-linked funds (equity, bond, property funds, ETFs) offer no capital protection: their value rises and falls with the markets. Many contracts mix the two." },
      { heading: "Fees and tax", body: "Fees to look at are entry fees on deposits, the contract's annual management fees, each unit-linked fund's own fees and any switching fees. Over time, a few tenths of a point make a big difference. Tax on gains becomes more favourable after the contract has been held for eight years. The FGAP can intervene if an eligible insurer fails, generally up to €70,000 per insured person, subscriber or beneficiary per insurer. It does not protect against market losses." },
    ],
    example: "Fictional example: €20,000 is paid in, 70% into the euro fund and 30% into an equity unit-linked fund. If shares fall 20% in the same year and the euro fund pays 2.5% net, the contract is worth about 14,350 + 4,800 = €19,150.",
    keyPoints: [
      "Assurance vie is a contract; the money remains available through surrender.",
      "Euro fund: the scope of capital protection and fees depends on the contract.",
      "Unit-linked funds: no capital protection, variable value.",
      "Tax on gains becomes more favourable after eight years.",
    ],
    limits: [
      "A euro fund's past return says nothing about its future return.",
      "Tax rules change; check them on impots.gouv.fr or with a professional.",
    ],
    quiz: [
      { prompt: "Taking money out of an assurance vie contract is called:", options: ["A switch", "A surrender (rachat)", "A top-up payment"], explanation: "The withdrawal is called a surrender; it is possible at any time." },
      { prompt: "In the euro fund:", options: ["The contract provides capital protection whose scope may vary", "The capital follows stock market swings", "The return is fixed for the whole term"], explanation: "The insurer commits to the value of the capital, net of fees." },
      { prompt: "Unit-linked funds:", options: ["Are protected by the insurer, like the euro fund", "Have a return known in advance each year", "Can lose value"], explanation: "Their value follows the markets, up and down." },
      { prompt: "Tax on assurance vie gains becomes more favourable after:", options: ["4 years", "8 years", "12 years"], explanation: "Eight years of holding the contract is the key threshold." },
      { prompt: "In the example, why is the contract worth less than €20,000?", options: ["The fall in shares exceeds the euro fund's gain", "The euro fund lost value this year", "Entry fees taken at subscription absorbed €850"], explanation: "€6,000 in shares falls by €1,200; €14,000 in euros gains €350: €19,150 in total." },
    ],
  },
  11: {
    title: "Return, risk and investment horizon",
    objective: "Understand the link between expected return and risk, and the role of the horizon in choosing a product.",
    sections: [
      { heading: "Return and risk go together", body: "In finance, a potentially higher return comes with higher risk: swings in value, possible loss, lock-up period. An investment promising a high return, zero risk and immediate availability all at once should raise suspicion. This triangle of return, risk and availability helps place any product: you generally cannot get the maximum on all three sides at the same time." },
      { heading: "The role of the horizon", body: "The horizon is how long the money can stay invested without being needed. Over a short horizon, a temporary fall can force a sale at a loss. Over a long horizon, swings have more time to even out, though this is not assured. Historically, shares have gone through falls lasting several years. Matching each project with its horizon (under 2 years, 2 to 8 years, over 8 years) clarifies thinking." },
      { heading: "Measuring risk", body: "Volatility measures how much an investment swings. The maximum historical drawdown (fall from a peak to the next low) gives a concrete idea of difficult periods. In European regulatory documents, the summary risk indicator ranks products from 1 (lowest risk) to 7 (highest risk). These measures describe the past and do not predict the future." },
    ],
    example: "Fictional example: an investment falls from €10,000 to €6,500 during a crisis, then recovers. Its maximum drawdown is 35%. To get back to €10,000, it must then rise by about 54% (3,500 / 6,500).",
    keyPoints: [
      "A potentially higher return goes with higher risk.",
      "Return, risk and availability cannot all be maximised together.",
      "Each project's horizon guides the type of product that can be considered.",
      "After a 35% loss, about +54% is needed to get back to the starting point.",
    ],
    limits: [
      "A long horizon does not eliminate the risk of loss.",
      "Risk measures are calculated on the past and guarantee nothing for the future.",
    ],
    quiz: [
      { prompt: "An investment promising a high return, zero risk and immediate availability:", options: ["Should raise suspicion", "Matches a regulated savings account", "Is reserved for experienced investors"], explanation: "You generally cannot have all three; this promise is a warning sign." },
      { prompt: "The investment horizon is:", options: ["The maximum period allowed for an investment", "How long the money can stay invested", "The date when the investment will peak"], explanation: "It is the period during which you can do without this money." },
      { prompt: "The European summary risk indicator ranges from:", options: ["0 to 10", "1 to 5", "1 to 7"], explanation: "It ranks products from 1 (lowest risk) to 7 (highest risk)." },
      { prompt: "After a 50% fall, what rise is needed to get back to the start?", options: ["+50%", "+100%", "+75%"], explanation: "From 100 to 50, it must double (+100%) to get back to 100." },
      { prompt: "A long horizon:", options: ["Removes the risk of loss beyond ten years of holding", "Gives swings more time, without certainty", "Makes the invested money available more quickly"], explanation: "It gives time, but no recovery is assured." },
    ],
  },
  12: {
    title: "Diversification and allocation",
    objective: "Understand what diversification is, what it reduces and what it does not, and the idea of allocation.",
    sections: [
      { heading: "Not putting everything in one place", body: "Diversifying means spreading savings across several investments whose values do not always move in the same direction. A company's failure weighs little if it is only a small part of the whole. Diversification thus reduces the risk specific to an issuer, a sector or a country. It does not remove market risk: in a general crisis, most risky assets fall together." },
      { heading: "Ways to diversify", body: "You can diversify along several lines: asset classes (money market, bonds, shares, property), geographic areas, business sectors, currencies, and time. Investing through regular contributions rather than all at once spreads the entry price: this is called regular investing (or pound-cost averaging). It does not guarantee a better result, but it reduces the impact of choosing one particular moment." },
      { heading: "Allocation and rebalancing", body: "Allocation is the chosen split between the main asset classes, for example a secure portion and a market-exposed portion. Over time, differences in performance distort it: the part that has risen weighs more. Rebalancing means periodically returning to the original split. Allocation depends on each person's horizon, tolerance for losses and plans." },
    ],
    example: "Fictional example: a starting allocation of 60% in a secure fund and 40% in an equity fund, on €10,000. After a year in which shares rise 25% and the secure fund 2%, the split becomes about 55% / 45% (€6,120 and €5,000).",
    keyPoints: [
      "Diversification reduces the risk specific to an issuer, a sector or a country.",
      "It does not remove market risk.",
      "Regular contributions spread the entry price over time.",
      "Rebalancing brings the allocation back to the chosen split.",
    ],
    limits: [
      "Holding many products is not necessarily diversification if they contain the same securities.",
      "No allocation suits everyone; this lesson recommends none.",
    ],
    quiz: [
      { prompt: "Diversification mainly reduces:", options: ["The risk specific to an issuer or sector", "Market risk as a whole, in a crisis", "The fees charged each year on investments"], explanation: "It limits the impact of a single failure, not overall market risk." },
      { prompt: "In a general crisis:", options: ["Shares and bonds always fall together", "Most risky assets can fall together", "A diversified portfolio cannot fall"], explanation: "Market risk affects a large share of assets at the same time." },
      { prompt: "Regular contributions make it possible to:", options: ["To get the lowest price of the year", "To avoid market falls", "To spread the entry price over time"], explanation: "They reduce the impact of choosing one particular moment, without guaranteeing the result." },
      { prompt: "Rebalancing means:", options: ["Returning to the chosen split", "Increasing the part that rose most", "Changing allocation every year"], explanation: "It corrects the drift in allocation caused by differences in performance." },
      { prompt: "Holding five funds that contain the same shares is:", options: ["Maximum diversification", "Limited diversification", "Geographic diversification"], explanation: "If they contain the same securities, the risk remains concentrated." },
    ],
  },
};
