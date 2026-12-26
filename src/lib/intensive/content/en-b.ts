/** Intensive programme — English, lessons 13 to 24 (same order and answers as French). */
import type { LessonTranslation } from "../types.ts";

export const EN_B: Record<number, LessonTranslation> = {
  13: {
    title: "Shares: becoming a part-owner of a company",
    objective: "Understand what a share is, where its possible gains and losses come from, and how its price is formed.",
    sections: [
      { heading: "What a share is", body: "A share is a portion of a company's capital. Its holder, the shareholder, is a part-owner of the company in proportion to their shares. They can vote at the general meeting and receive part of the profits paid out, called a dividend, when the company decides to pay one. Nothing obliges a company to pay a dividend, and its amount can fall or be cut from one year to the next." },
      { heading: "How the price is formed", body: "On a stock market, a share's price results from buy and sell orders meeting. It reflects investors' expectations about the company's future results, interest rates, the economic climate and general sentiment. It can therefore stray for a long time from what some consider its value. The price changes continuously during trading hours." },
      { heading: "Possible gains and losses", body: "The shareholder's result combines the change in price (capital gain or loss) and any dividends. The loss can reach the whole amount invested if the company goes bankrupt, for a share bought with cash, without leverage. Fees may add to the loss; borrowing, short selling and derivatives carry other risks. Common indicators: earnings per share, the price-to-earnings ratio (P/E) and dividend yield. These are reading tools, not signals." },
    ],
    example: "Fictional example: 20 shares are bought at €50 (€1,000). A dividend of €1.50 per share is paid (€30). A year later, the share trades at €46. Result before fees and tax: (46 − 50) × 20 + 30 = −€50, or −5%.",
    keyPoints: [
      "A share is a portion of a company's capital.",
      "A dividend is never compulsory and can fall or disappear.",
      "The price reflects expectations and changes continuously.",
      "A share bought without leverage can lose its entire value; fees are separate.",
    ],
    limits: [
      "Indicators such as the P/E are read by comparison and do not say whether a share will rise or fall.",
      "This lesson names no company and is not a recommendation.",
    ],
    quiz: [
      { prompt: "Holding a share means:", options: ["Lending money to a company", "Owning part of its capital", "Owning part of its debts"], explanation: "The shareholder is a part-owner of the company in proportion to their shares." },
      { prompt: "A dividend is:", options: ["Paid every year, whatever the results", "Set by the AMF for each company", "Paid out if the company decides to"], explanation: "Nothing obliges a company to pay one, and its amount can vary." },
      { prompt: "For a share bought with cash without leverage, the maximum loss before fees is:", options: ["The amount invested", "Twice the amount invested", "Unlimited"], explanation: "If the company fails, the share can lose all its value, but not more." },
      { prompt: "A share's price results from:", options: ["A decision taken by the AMF each morning", "Buy and sell orders meeting", "The amount of the last dividend paid to shareholders"], explanation: "Supply and demand on the market set the price continuously." },
      { prompt: "In the example, what is the result before fees and tax?", options: ["+€30", "−€80", "−€50"], explanation: "An €80 capital loss partly offset by €30 of dividends: −€50." },
    ],
  },
  14: {
    title: "Bonds and the link with interest rates",
    objective: "Understand what a bond is, the risks it carries and why its price moves with interest rates.",
    sections: [
      { heading: "Lending to an issuer", body: "A bond is a debt security: the investor lends money to a government or a company. In return, the issuer plans to pay regular interest, called coupons, and to repay the capital at maturity. Unlike a shareholder, a bondholder does not own the company, but is in principle repaid before shareholders if difficulties arise." },
      { heading: "Credit risk", body: "The first risk is that the issuer cannot pay the coupons or repay the capital: this is credit risk, or default risk. Rating agencies assess this risk with grades from AAA down to speculative categories. An issuer seen as weaker generally has to offer a higher rate to find lenders. A high rate therefore often signals higher risk." },
      { heading: "Price and rates move in opposite directions", body: "A bond can be sold on the market before maturity. If interest rates rise, new bonds pay more: older, lower-paying ones see their price fall. If rates fall, the reverse happens. This sensitivity is greater the further away the maturity. Held to maturity without default by the issuer, the bond is repaid at its planned value." },
    ],
    example: "Fictional example: a €1,000 bond pays a 3% coupon (€30 a year) for 5 years. If market rates rise to 5%, a buyer can get €50 a year elsewhere: for the old bond to remain attractive, its resale price falls, here to around €910.",
    keyPoints: [
      "A bond is a loan to a government or a company.",
      "Credit risk is the risk that the issuer does not repay.",
      "A higher rate often signals higher credit risk.",
      "When rates rise, the price of existing bonds falls, and vice versa.",
    ],
    limits: [
      "Agency ratings are opinions and can be revised.",
      "Bond funds have no single maturity: their value does not automatically return to a planned amount.",
    ],
    quiz: [
      { prompt: "Holding a bond means:", options: ["Being a shareholder of the issuer", "Having lent money to an issuer", "Owning part of a property fund"], explanation: "A bondholder is a lender, not an owner." },
      { prompt: "A bond's coupon is:", options: ["The interest paid by the issuer", "The resale price on the market", "The grade given by an agency"], explanation: "It is the planned interest, paid periodically." },
      { prompt: "If market interest rates rise, the price of existing bonds:", options: ["Rises", "Does not change", "Falls"], explanation: "New issues pay more: older ones lose value on resale." },
      { prompt: "An issuer seen as weaker generally has to:", options: ["Offer a lower rate", "Offer a higher rate", "Repay earlier"], explanation: "It offsets the default risk with higher pay." },
      { prompt: "A bond price is more sensitive to rates when:", options: ["Maturity is far away", "Maturity is close, within a year", "The coupon paid each year is high"], explanation: "The further away the maturity, the more the price reacts to rate changes." },
    ],
  },
  15: {
    title: "Investment funds and ETFs",
    objective: "Understand how a fund works, active and passive management, and how an ETF works.",
    sections: [
      { heading: "How a fund works", body: "An investment fund (UCITS, FCP, SICAV) pools money from many savers to invest in a set of securities according to a defined policy. Each saver holds units whose value, the net asset value, follows that of the securities held. A fund gives access to diversification that is hard to build alone with small amounts. The fund's assets are kept separate from those of the management company." },
      { heading: "Active and passive management", body: "In active management, a manager picks securities aiming to beat a benchmark index; fees are generally higher and, according to regularly published comparative studies, most active funds do worse than their index over long periods, after fees. In passive (or index) management, the fund seeks to replicate an index, such as an index of large European or global companies, with lower fees." },
      { heading: "The ETF", body: "An ETF is a fund whose units trade on an exchange. An index ETF (or tracker) seeks to follow an index; an active ETF follows a manager's investment policy. An index ETF can replicate an index by holding securities (physical replication) or through a swap contract (synthetic replication). The market price may differ from net asset value. Reference points: strategy, ongoing charges, tracking difference where relevant, currency, size and distribution or accumulation." },
    ],
    example: "Fictional example: two funds track the same index. One has 0.20% ongoing charges, the other 1.80%. On €10,000 over 20 years, with the index rising steadily by 5% a year, the difference in fees amounts to about €6,800 at the end (about €25,500 versus €18,800).",
    keyPoints: [
      "A fund pools savings to invest in a set of securities.",
      "Active management: trying to beat an index, with higher fees.",
      "Passive management: replicating an index, with lower fees.",
      "An ETF is a listed fund, index-tracking or active, whose fees and strategy appear in its documents.",
    ],
    limits: [
      "An index ETF is exposed to both falls and rises in its index. Leveraged and inverse products have special mechanisms and may not track the index's cumulative movement.",
      "The example assumes steady growth, which never happens on markets.",
    ],
    quiz: [
      { prompt: "A fund's net asset value is:", options: ["The value of one unit of the fund", "The minimum amount to invest", "Total annual fees"], explanation: "It follows the value of the securities held by the fund." },
      { prompt: "Passive management seeks to:", options: ["Beat the index by picking securities", "Replicate an index", "Limit falls through selection"], explanation: "An index fund replicates an index, usually with lower fees." },
      { prompt: "An ETF differs from a traditional fund because it:", options: ["Has no management fees", "Protects the capital invested", "Is listed and traded during the session"], explanation: "It is bought and sold like a share, during trading hours." },
      { prompt: "Synthetic replication works through:", options: ["Buying all the index securities", "A swap contract with a bank", "Picking the best securities"], explanation: "The fund obtains the index performance through a swap contract." },
      { prompt: "In the example, where does the gap of about €6,800 come from?", options: ["Only from the difference in fees", "From index tracking error", "From a difference in tax"], explanation: "Both funds track the same index; only the fees differ." },
    ],
  },
  16: {
    title: "Fees and their effect over time",
    objective: "Identify the different fees on an investment and measure their cumulative effect.",
    sections: [
      { heading: "Families of fees", body: "There are entry fees (on deposits or subscriptions), brokerage fees (on each stock market order), a fund's annual ongoing charges, contract or mandate management fees, account custody fees and any exit or switching fees. Some are visible on statements; others are taken directly from the fund's value and go more unnoticed." },
      { heading: "Where to find them", body: "A product's key information document (KID) presents its costs and their effect on return over several holding periods. The institution's price list details brokerage and custody fees. Each year, institutions must send a summary of the costs and charges incurred. Comparing two products means adding up all fees, not just the most visible one." },
      { heading: "The cumulative effect", body: "Fees are taken every year, whether the investment rises or falls. They also reduce the sum that earns compound interest, so their effect grows with time. A gap of 1 point in annual fees can represent a large share of the final gain over 20 or 30 years. Fees are one of the few parameters known in advance, unlike future performance." },
    ],
    example: "Fictional example: €200 paid in every month for 25 years (€60,000 in total), with gross growth of 5% a year. With 0.5% annual fees, final capital is about €109,000; with 2%, about €88,700. The difference in fees amounts to about €20,000.",
    keyPoints: [
      "Entry fees, brokerage, ongoing charges, custody fees, management fees: each family counts.",
      "The KID presents costs and their effect depending on the holding period.",
      "Fees reduce the base that earns compound interest.",
      "Fees are known in advance, unlike performance.",
    ],
    limits: [
      "Low fees do not make a product suitable for a situation: risk and horizon matter too.",
      "The example assumes steady growth, which is unrealistic on markets.",
    ],
    quiz: [
      { prompt: "A fund's ongoing charges are:", options: ["Taken from the fund's value", "Billed separately on the statement", "Paid only once, on entry"], explanation: "They reduce the net asset value and often go unnoticed." },
      { prompt: "Which document presents a product's costs by holding period?", options: ["The bank's price list", "The key information document (KID)", "The account statement sent each year"], explanation: "The KID presents costs and their effect on return." },
      { prompt: "Why does the effect of fees grow over time?", options: ["Because fees rise every year", "Because performance falls over time", "Because they shrink the compounding base"], explanation: "Each euro taken no longer earns interest in later years." },
      { prompt: "Fees are taken:", options: ["Only in years when markets rise", "Whether the investment rises or falls", "Only when you exit the investment"], explanation: "They apply every year, whatever the performance." },
      { prompt: "Which of these is known in advance?", options: ["Fees", "Future performance", "Future inflation"], explanation: "Fees appear in the documents; future performance is unknown." },
    ],
  },
  17: {
    title: "Wrappers: securities account, PEA, assurance vie, PER",
    objective: "Distinguish the investment (what you hold) from the wrapper (the framework that holds it) and know the main French wrappers.",
    sections: [
      { heading: "Investment and wrapper", body: "The same fund or ETF can be held in different wrappers. The wrapper is the legal and tax framework: it determines what can go into it, the ceilings, access to the money and the tax on gains. Confusing the two is common. The choice of wrapper depends on the horizon, the planned use of the money and each person's tax situation." },
      { heading: "Securities account and PEA", body: "An ordinary securities account (CTO) has no statutory contribution ceiling and can hold securities from many markets, subject to the broker's product offering and applicable rules; realised gains and income received are generally taxable. A standard PEA holds eligible securities and funds, with a €150,000 contribution ceiling. The five-year period begins with the first payment; withdrawn gains after this period are generally exempt from income tax but social contributions remain due. A withdrawal before five years generally closes the plan, with exceptions." },
      { heading: "Assurance vie and PER", body: "Assurance vie (lesson 10) offers great flexibility and more favourable tax after eight years. The retirement savings plan (PER) is aimed at preparing for retirement: voluntary payments can be deducted from taxable income within certain limits, but the savings are in principle locked until retirement, except for early-release cases provided by law, such as buying a main home or certain life events." },
    ],
    example: "Fictional example: the same European equity ETF is held by Lucas in a CTO and by Inès in a PEA opened six years ago. For an equal gain, Lucas is taxed on his capital gain as soon as he sells; Inès, after five years, only pays social charges on the gain withdrawn.",
    keyPoints: [
      "The investment is what you hold; the wrapper is the tax framework that holds it.",
      "CTO: no statutory contribution ceiling, access subject to available products and rules; realised gains are generally taxable.",
      "PEA: eligible European securities, €150,000 ceiling, tax advantage after five years.",
      "PER: payments deductible within limits, savings locked except in specified cases.",
    ],
    limits: [
      "Ceilings and tax rules change: check them on service-public.gouv.fr and impots.gouv.fr.",
      "The value of a wrapper depends on each person's tax situation; this lesson recommends none.",
    ],
    quiz: [
      { prompt: "A tax wrapper notably determines:", options: ["The price of the securities held", "Tax and access to the money", "The risk level of the investments"], explanation: "The wrapper sets the legal and tax framework, not the investment's performance." },
      { prompt: "The deposit ceiling for a standard PEA is:", options: ["€150,000", "€22,950", "€100,000"], explanation: "The standard PEA is capped at €150,000 of deposits." },
      { prompt: "The ordinary securities account:", options: ["Is limited to European securities", "Is tax-exempt after 5 years", "Has no statutory contribution ceiling"], explanation: "A CTO may hold securities from many markets, subject to the broker's offering and applicable rules, without a statutory contribution ceiling." },
      { prompt: "After five years, gains withdrawn from a PEA:", options: ["Are exempt from all levies", "Bear social charges only", "Are subject to the flat-rate levy"], explanation: "The exemption covers income tax; social charges remain due." },
      { prompt: "Savings in a PER are in principle:", options: ["Available at any time, without conditions", "Locked until retirement, except set cases", "Available after five years of holding"], explanation: "Early release exists, for example to buy a main home." },
    ],
  },
  18: {
    title: "The principles of savings taxation",
    objective: "Understand the main principles of how savings income is taxed in France, without going into rates that change.",
    sections: [
      { heading: "What is taxed", body: "Savings income takes three forms: interest (bank savings accounts, bonds, term deposits), dividends (shares) and capital gains (the gain made on a sale). A capital gain is only taxed when it is realised, that is on sale; as long as the security is kept, the gain is called unrealised. Realised capital losses can, under conditions, be offset against capital gains of the same kind." },
      { heading: "Income tax and social charges", body: "In France, this income is in principle subject to two levies: income tax and social charges. By default, it is subject to a single flat-rate levy (PFU, or \"flat tax\") that combines both. Taxpayers may, by a global option, choose taxation at the progressive income tax scale, which can be worthwhile in some situations. The rates in force are published on impots.gouv.fr." },
      { heading: "Special regimes", body: "Some products have their own regime: tax-exempt regulated savings accounts, the PEA after five years, assurance vie with an annual allowance after eight years, the PER with a deduction on the way in and tax on the way out. Income received from abroad (dividends from US shares, for example) may suffer withholding tax in the country of origin, partly offset under tax treaties. The annual tax return uses the amounts from the tax form (IFU) sent by the institution." },
    ],
    example: "Fictional example: in May Sami sells fund units with a €800 capital gain and, in October, a share with a €300 capital loss. Subject to the offsetting rules, his net taxable gain for the year is €500.",
    keyPoints: [
      "Interest, dividends and capital gains are the three types of savings income.",
      "A capital gain is only taxed once realised, on sale.",
      "The single flat-rate levy applies by default; the progressive scale can be chosen instead.",
      "Some wrappers have their own tax regime.",
    ],
    limits: [
      "Rates and rules change with finance laws: only impots.gouv.fr is authoritative.",
      "This lesson does not replace a professional's advice for a particular situation.",
    ],
    quiz: [
      { prompt: "An unrealised capital gain:", options: ["Is taxed every 31 December", "Is only taxed on sale", "Is taxed at the time of purchase"], explanation: "Tax applies on realisation, that is on sale." },
      { prompt: "By default, taxable savings income is subject to:", options: ["The single flat-rate levy", "The progressive scale, with no option", "Social charges only"], explanation: "The PFU applies by default, with an option for the progressive scale." },
      { prompt: "Dividends from a foreign share may:", options: ["Be exempt in France", "Be taxed only abroad", "Suffer withholding tax at source"], explanation: "Withholding tax may apply, partly offset under tax treaties." },
      { prompt: "The IFU form sent by the institution is used to:", options: ["Open a securities account with a bank", "Declare savings income", "Work out the PEA's remaining ceiling"], explanation: "It summarises the income to report on the tax return." },
      { prompt: "In the example, Sami's net capital gain is:", options: ["€1,100", "€800", "€500"], explanation: "€800 gain minus a €300 offsettable loss: €500." },
    ],
  },
  19: {
    title: "Currencies and exchange-rate risk (EUR, USD, XOF)",
    objective: "Understand how a currency affects an investment's value and the special case of the CFA franc (XOF).",
    sections: [
      { heading: "Exchange-rate risk", body: "An investment in a currency other than the saver's combines two changes: that of the investment itself and that of the exchange rate. A US share that rises 10% in dollars may earn less, or even lose, in euros if the dollar falls against the euro over the same period. The effect also works the other way. Some funds are \"hedged\" against this risk, at a cost." },
      { heading: "The case of the CFA franc (XOF)", body: "The West African CFA franc (XOF), used by the eight WAEMU countries and managed by the BCEAO, has a fixed parity with the euro: €1 = 655.957 XOF. As long as this parity holds, there is no day-to-day exchange-rate risk between the euro and the XOF. However, an investment in XOF remains exposed to the risks of the market concerned, such as those of the BRVM, the regional stock exchange." },
      { heading: "Never add up different currencies", body: "Adding €1,000 and $1,000 makes no sense without converting at a specific rate and date. To track wealth spread across several currencies, it is clearer to show totals separately by currency, then possibly an indicative, dated conversion. This is the rule applied in the Aurevia Horizon journal. Exchange fees charged by intermediaries should also be taken into account." },
    ],
    example: "Fictional example: €1,000 is converted into dollars at €1 = $1.10 ($1,100) and invested. A year later, the investment is worth $1,210 (+10%). If the rate has moved to €1 = $1.21, the value in euros is €1,000: no gain in euros.",
    keyPoints: [
      "An investment in a foreign currency combines the change in the investment and in the exchange rate.",
      "A \"hedged\" fund limits exchange-rate risk, at a cost.",
      "The XOF has a fixed parity with the euro: €1 = 655.957 XOF.",
      "Totals in different currencies are shown separately, never added as they are.",
    ],
    limits: [
      "A fixed parity depends on monetary agreements that can change.",
      "Future exchange rates cannot be predicted.",
    ],
    quiz: [
      { prompt: "A US share rises 10% in dollars. In euros, the result:", options: ["Is always +10%, as in dollars", "Also depends on how the dollar moves", "Is always above +10% in euros"], explanation: "The exchange-rate change adds to or subtracts from the investment's change." },
      { prompt: "The parity between the euro and the CFA franc (XOF) is:", options: ["€1 = 655.957 XOF", "Variable with the market", "€1 = 100 XOF"], explanation: "The XOF has a fixed parity with the euro." },
      { prompt: "A fund \"hedged\" against exchange-rate risk:", options: ["Removes all risk of loss", "Costs the saver nothing", "Limits the currency effect, at a cost"], explanation: "Hedging has a cost and does not protect against a fall in the investment itself." },
      { prompt: "Adding €1,000 and $1,000 without conversion:", options: ["Gives €2,000", "Makes no sense", "Gives $2,000"], explanation: "You need to convert at a specific rate and date, or show totals separately." },
      { prompt: "In the example, why is the gain in euros zero?", options: ["The rise is offset by the dollar's fall", "The investment fell in dollars over the year", "Exchange fees absorbed the whole gain"], explanation: "+10% in dollars, but the dollar lost about 9% against the euro: 1,210 / 1.21 = €1,000." },
    ],
  },
  20: {
    title: "Property: owning, letting or going through an investment",
    objective: "Compare the main ways of being exposed to property and their characteristics in terms of cost, liquidity and risk.",
    sections: [
      { heading: "Main home and buy-to-let", body: "A main home is first of all a place to live; in France, the capital gain on its resale is tax-exempt. Buy-to-let aims for rent and possibly a capital gain. It involves purchase costs (notary, possibly agency fees), maintenance, property tax, risks of vacancy and unpaid rent, and tax on rental income. The gross yield (annual rent / price) differs sharply from the yield net of costs and tax." },
      { heading: "Property funds: SCPI and real estate funds", body: "SCPIs (French real estate investment companies) buy and manage a portfolio of buildings, most often offices, shops or healthcare premises, and pay out part of the rent to unit holders. They make it possible to invest small amounts with delegated management. Their subscription fees are often high, selling units can take time, and the value of units can fall, as some recent declines have shown." },
      { heading: "Crowdfunding and fractional property", body: "Property crowdfunding can involve loans or subscriptions for securities. Fractional property may involve securities or rights to income, depending on the structure; it does not always mean ownership of the building. For investment crowdfunding under the European regime, the platform must be a PSFP authorised to operate in France (French authorisation or a European passport). For other fractional offers, the required status depends on the structure. Partial or total loss and lack of liquidity are possible. The Property section of Aurevia Horizon explains these mechanisms." },
    ],
    example: "Fictional example: a studio bought for €150,000 (costs included) is let for €650 a month, or €7,800 a year: a gross yield of 5.2%. After property tax, non-recoverable charges, insurance and one month's vacancy (about €2,300 in total), the yield before tax falls to about 3.7%.",
    keyPoints: [
      "A rental property's gross yield differs sharply from its net yield.",
      "SCPIs pool a property portfolio, often with high entry fees.",
      "The value of SCPI units can fall and selling them can take time.",
      "Investment crowdfunding requires an authorised PSFP; other fractional offers may be subject to different statuses. Risk of loss.",
    ],
    limits: [
      "Property is not very liquid: selling a property or units can take months.",
      "This lesson does not compare buying and renting for a given situation.",
    ],
    quiz: [
      { prompt: "A rental property's gross yield is calculated as:", options: ["Annual rent / purchase price", "Rent net of charges / price", "Resale price / purchase price"], explanation: "It is the ratio of annual rent to price, before costs and tax." },
      { prompt: "An SCPI:", options: ["Guarantees the value of its units at all times", "Manages buildings and pays out rent", "Lends money to property developers"], explanation: "It pools a property portfolio; the value of units can fall." },
      { prompt: "Selling SCPI units:", options: ["Is immediate, like a share", "Is guaranteed by the management company", "Can take time"], explanation: "A buyer must be found or the SCPI must have cash available." },
      { prompt: "For property crowdfunding under the European regime, the platform must be:", options: ["PSFP authorised in France", "Simply registered with ORIAS", "A bank"], explanation: "PSFP status may come from French authorisation or a European passport. AMF and ESMA registers help verify authorisation." },
      { prompt: "In the example, why does the yield go from 5.2% to about 3.7%?", options: ["Charges, property tax and vacancy", "Income tax on the year's rental income", "Interest on the studio's mortgage"], explanation: "€7,800 − €2,300 = €5,500, about 3.7% of €150,000." },
    ],
  },
  21: {
    title: "Behavioural biases",
    objective: "Recognise the main biases that influence financial decisions and the safeguards that limit their effect.",
    sections: [
      { heading: "Mental shortcuts", body: "Behavioural finance shows that financial decisions are not always rational. Loss aversion makes a loss feel stronger than a gain of the same amount. Overconfidence leads people to overestimate their ability to predict. Confirmation bias leads them to look for information that supports an idea they already hold. These biases are universal: knowing them does not remove them, but helps spot them." },
      { heading: "Anchoring, herding and availability", body: "Anchoring means fixating on a reference figure, such as a security's purchase price, at the expense of new information. Herding pushes people to do what the majority does, for example investing in whatever everyone is talking about on social media. Availability bias gives too much weight to recent or spectacular events. These mechanisms amplify market movements, both up and down." },
      { heading: "Safeguards", body: "A few practices limit the effect of biases: writing down your rules in advance (amount, frequency, reasons for review), automating contributions, setting a cooling-off period before any major decision, checking investments less often, and keeping a decision journal with the reasons behind each choice. Rereading the journal afterwards helps tell a good decision from a lucky result. That is the role of the Aurevia Horizon journal." },
    ],
    example: "Fictional example: Hugo bought a security at €40. It is worth €28 and Hugo refuses to consider any review \"until it gets back to €40\". The purchase price acts as an anchor: it says nothing about the company's current situation.",
    keyPoints: [
      "Loss aversion makes a loss feel stronger than an equivalent gain.",
      "Overconfidence, confirmation, anchoring, herding, availability: universal biases.",
      "Written rules, automation and a cooling-off period limit their effect.",
      "A decision journal tells a good decision from a lucky result.",
    ],
    limits: [
      "Knowing your biases is not enough to neutralise them.",
      "This lesson describes mechanisms; it does not judge anyone's decisions.",
    ],
    quiz: [
      { prompt: "Loss aversion means:", options: ["A loss weighs more than an equal gain", "You avoid all loss by investing little", "You overestimate your forecasting ability"], explanation: "The pain of a loss outweighs the pleasure of an equivalent gain." },
      { prompt: "Fixating on your purchase price to decide is an example of:", options: ["Confirmation bias", "Anchoring bias", "Availability bias"], explanation: "The purchase price acts as an anchor, though it says nothing about the current situation." },
      { prompt: "Investing in whatever everyone is talking about on social media illustrates:", options: ["Loss aversion", "Overconfidence", "Herding"], explanation: "Herding pushes people to follow the majority's behaviour." },
      { prompt: "Which is a safeguard against biases?", options: ["Checking investments more often", "Writing down your rules in advance", "Deciding as soon as news breaks"], explanation: "Rules written in advance limit decisions made under emotion." },
      { prompt: "A decision journal is mainly used to:", options: ["Judging a decision regardless of the outcome", "Forecasting future stock price movements", "Working out the year's taxes more easily"], explanation: "Rereading the reasons for a decision lets you judge its quality regardless of the outcome." },
    ],
  },
  22: {
    title: "Spotting and avoiding financial scams",
    objective: "Recognise the signs of the most common scams and know how to check an intermediary.",
    sections: [
      { heading: "Warning signs", body: "Financial scams share common traits: promises of high, fast returns, insistence that there is nothing to lose, pressure to decide quickly, unsolicited contact (call, message, social media ad), requests for a transfer to a foreign account or payment in crypto-assets, a contact claiming to be an adviser from a well-known bank. The more attractive the promise, the more checking is needed." },
      { heading: "Common forms", body: "Common frauds include fake crypto-asset or Forex investments, fake high-rate savings accounts using a bank's name, investments in unusual assets (wine, watches, parking spaces) presented as safe, pyramid schemes that pay early investors with later investors' money, and fake bank advisers asking you to approve a transaction. Fraudsters often impersonate authorised companies." },
      { heading: "Check before acting", body: "The AMF publishes blacklists of unauthorised websites and companies and warnings. The ORIAS register shows whether an intermediary (financial investment adviser, broker) is registered. The REGAFI register lists authorised banking and payment institutions. AMF Épargne Info Service answers savers' questions. In the event of fraud, filing a complaint and reporting to the authorities are the usual steps." },
    ],
    example: "Fictional example: Mariam receives a message offering a \"savings account\" at 9% a year, \"capital protected\", in the name of a major bank, to be opened within 48 hours by transfer to a foreign account. A rate far above market savings accounts, urgency and a foreign account: three warning signs together.",
    keyPoints: [
      "A high return, a claimed absence of risk and urgency are warning signs.",
      "Fraudsters often impersonate authorised companies.",
      "AMF blacklists and the ORIAS and REGAFI registers make it possible to check.",
      "A genuine bank adviser never asks for your codes or for approval of an unknown transaction.",
    ],
    limits: [
      "Being absent from a blacklist does not prove an offer is legitimate.",
      "Fraud techniques evolve: AMF warnings are updated regularly.",
    ],
    quiz: [
      { prompt: "Which is a typical warning sign of a scam?", options: ["A key information document is provided", "Pressure to decide within 48 hours", "An adviser registered with ORIAS"], explanation: "Urgency prevents checking: it is a classic fraud technique." },
      { prompt: "Where can you check whether an investment website is among unauthorised players?", options: ["On the AMF blacklists", "In the site's customer reviews", "In the site's legal notice"], explanation: "The AMF publishes blacklists and warnings." },
      { prompt: "A pyramid scheme:", options: ["A highly diversified share investment", "A regulated savings product", "Pays earlier investors with newcomers' money"], explanation: "It collapses when new investors are no longer enough." },
      { prompt: "If a website is not on the blacklists, is it necessarily legitimate?", options: ["Yes, these lists are complete", "No, its authorisation must also be checked", "Yes, if it shows a company number"], explanation: "Blacklists are not exhaustive; authorisation must be checked." },
      { prompt: "The ORIAS register lets you check:", options: ["An intermediary's registration", "A banking institution's authorisation", "The blacklist of fraudulent sites"], explanation: "ORIAS lists registered insurance, banking and finance intermediaries." },
    ],
  },
  23: {
    title: "Reading financial information",
    objective: "Know where to find reliable information on a product or a company, and tell it apart from marketing.",
    sections: [
      { heading: "Regulatory documents", body: "For a fund or investment product, the key information document (KID) sets out in a few pages the objective, the risk indicator from 1 to 7, the performance scenarios and the costs. The prospectus, longer, details the operating rules. For a listed company, the annual report and results announcements present its business, accounts and risks. These documents commit their issuer." },
      { heading: "Information and marketing", body: "An advert, an influencer video or a sponsored article do not carry the same obligations as a regulatory document. Regulation requires marketing to be clear, fair and not misleading, and to present risks in a balanced way, but it is still designed to persuade. Paid content must be flagged as such. Going back to the regulatory source makes it possible to check what is claimed." },
      { heading: "Reading a figure with perspective", body: "A few questions help read any figure: over what period is it calculated? Is it before or after fees and tax? Is it annualised or cumulative? What benchmark is used for comparison? Are past performances shown with their worst years? A 40% performance over five years corresponds to about 7% a year, which is not the same information." },
    ],
    example: "Fictional example: an advert highlights \"+60%\". The KID reveals that it is a cumulative performance over ten years, before fees, so less than 5% a year, with one year at −25% and a risk indicator of 6 out of 7.",
    keyPoints: [
      "The KID summarises a product's objective, risk (1 to 7), scenarios and costs.",
      "The annual report and results announcements inform about a listed company.",
      "Marketing must be balanced but is still designed to persuade.",
      "Period, fees, annualisation and benchmark change the meaning of a figure.",
    ],
    limits: [
      "A KID's performance scenarios are simulations, not forecasts.",
      "This lesson assesses no product or company.",
    ],
    quiz: [
      { prompt: "A fund's KID notably presents:", options: ["Objective, risk, scenarios and costs", "The management company's annual results", "The manager's price forecasts"], explanation: "It is a short, standardised regulatory document." },
      { prompt: "A sponsored video about an investment:", options: ["Has the same value as a prospectus", "Must be flagged and aims to persuade", "Is checked in advance by the AMF"], explanation: "It must be flagged and does not replace regulatory documents." },
      { prompt: "A 40% performance over five years corresponds to about:", options: ["8% a year", "5% a year", "7% a year"], explanation: "1.40 to the power 1/5 gives about 1.07, or about 7% a year." },
      { prompt: "A KID's performance scenarios are:", options: ["Simulations", "Commitments by the issuer", "Averages of the last 5 years"], explanation: "They are simulations that guarantee no result." },
      { prompt: "In the example, what information changes how \"+60%\" reads?", options: ["It is annualised over a ten-year period", "It is cumulative over ten years, before fees", "It is calculated after tax and after fees"], explanation: "Cumulative over ten years and before fees, it corresponds to less than 5% a year." },
    ],
  },
  24: {
    title: "Building your personal financial method",
    objective: "Bring the programme's notions together into a personal, written and revisable method, with no product recommendation.",
    sections: [
      { heading: "The steps in order", body: "The programme follows a logical order: know your situation (lesson 1), keep a budget (lesson 2), build an emergency fund (lesson 3), deal with costly debts (lessons 5 to 7), and only then consider investments suited to each horizon (lessons 9 to 20). This order is not a rule, but it avoids fragile situations, such as putting into the stock market money you might need the following month." },
      { heading: "Goals, horizons, constraints", body: "A personal method starts by listing your goals (reserve, project in 3 years, retirement), their approximate amount and their horizon. Then come the constraints: tolerance for losses, stable or irregular income, family situation, knowledge. Matching each goal with its horizon helps choose consistent categories of products, bearing in mind that several goals often coexist." },
      { heading: "Write, apply, review", body: "A written method states: what, how much, how often, in which wrapper, and when it will be reviewed (change of situation, annual review). It can be tracked in the Aurevia Horizon journal. For a personalised recommendation, only an authorised professional can step in: in France, for example, a financial investment adviser (CIF) registered with ORIAS or an authorised investment services provider, after assessing the situation." },
    ],
    example: "Fictional example of a structure (no product): \"Goal 1: reserve of 4 months' spending, immediate horizon, €150/month until reached. Goal 2: project in 4 years, €100/month, low-risk product. Goal 3: long term, €80/month. Review every January or if my situation changes.\"",
    keyPoints: [
      "Situation, budget, reserve, debts, then investments: an order that avoids fragile situations.",
      "Each goal has an amount, a horizon and constraints.",
      "A written method states what, how much, when, and when to review it.",
      "A personalised recommendation is a matter for a professional authorised for the activity.",
    ],
    limits: [
      "This programme is educational: it does not tell anyone what to do with their money.",
      "A method must be reviewed when the situation changes.",
    ],
    quiz: [
      { prompt: "In the programme's logical order, what comes before stock market investments?", options: ["Choosing a tax wrapper", "Budget, reserve and costly debts", "Opening a securities account"], explanation: "This order avoids, for example, putting into the stock market money needed in the short term." },
      { prompt: "For each goal, a personal method notably states:", options: ["The amount and the horizon", "The product to choose", "The target stock price"], explanation: "Amount and horizon guide the choice of product categories." },
      { prompt: "A written method should be reviewed:", options: ["Only when markets fall sharply", "Every week, as a matter of principle", "At a review or when the situation changes"], explanation: "Regular review, and review when life changes, keeps it relevant." },
      { prompt: "Who can provide a personalised investment recommendation?", options: ["An educational app", "A CIF registered with ORIAS", "A finance influencer"], explanation: "Only an authorised professional can give personalised advice after analysing the situation." },
      { prompt: "This programme:", options: ["Says which products to choose", "Targets a precise financial result", "Gives notions, not advice"], explanation: "It provides notions and a method, with no personalised recommendation." },
    ],
  },
};
