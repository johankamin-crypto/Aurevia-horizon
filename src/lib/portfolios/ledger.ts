/** Exact decimal bookkeeping for a declared, single-currency, long-only investment account.
 * Amounts are integer units of 10^-8. No FX, no inferred quote, no recommendation.
 * Weighted average moving basis includes buy fees; sell fees reduce proceeds.
 */
export const SCALE = 100_000_000n;
const DECIMAL = /^(-?)([0-9]+)(?:\.([0-9]{1,8}))?$/;
export type Currency = "EUR" | "USD" | "XOF";
export type Wrapper = "pea" | "cto" | "brvm" | "other";
export type Kind = "deposit" | "withdrawal" | "buy" | "sell" | "dividend" | "fee";
export type Instrument = { id: string; name: string; ticker: string | null; isin: string | null; market: "EU" | "US" | "BRVM" };
export type Transaction = {
  id: string; ordinal: number; occurred_on: string; kind: Kind; reference_id: string | null;
  quantity: string | null; unit_price: string | null; amount: string | null; fee: string; instrument: Instrument | null;
};
export type ManualQuote = { reference_id: string; price: string; quoted_on: string; source_label: string };
export type Detail = { transactions: Transaction[]; quotes: ManualQuote[] };
export type PortfolioSummary = {
  id: string; name: string; wrapper: Wrapper; currency: Currency; created_at: string; editable: boolean;
  cash: string; contributions: string; withdrawals: string; known_total: string; total_value: string | null; gain: string | null;
  open_positions: number; missing_quotes: number; stale_quotes: number; oldest_quote: string | null;
};

export function decimal(value: string): bigint {
  const match=DECIMAL.exec(value);
  if (!match) throw new Error("PORTFOLIO_INVALID_DECIMAL");
  return (match[1] === "-" ? -1n : 1n) * (BigInt(match[2]!) * SCALE + BigInt((match[3] ?? "").padEnd(8,"0")));
}
export function decimalString(value: bigint): string {
  const negative=value<0n;
  const abs=negative ? -value : value;
  const tail=(abs%SCALE).toString().padStart(8,"0").replace(/0+$/,"");
  return `${negative?"-":""}${abs/SCALE}${tail ? "."+tail : ""}`;
}
function roundDiv(value: bigint, by: bigint): bigint {
  if (by <= 0n) throw new Error("PORTFOLIO_INVALID_DENOMINATOR");
  return value < 0n ? -roundDiv(-value,by) : (value + by/2n)/by;
}
export function multiply(a: bigint,b: bigint): bigint { return roundDiv(a*b,SCALE); }
const parseField=(value: string | null): bigint => { if (value===null) throw new Error("PORTFOLIO_MISSING_AMOUNT"); return decimal(value); };
const positive=(value: bigint) => {if (value<=0n) throw new Error("PORTFOLIO_INVALID_AMOUNT"); return value; };
const nonnegative=(value: bigint) => {if (value<0n) throw new Error("PORTFOLIO_INVALID_AMOUNT"); return value; };

type Position = { instrument: Instrument; shares: bigint; basis: bigint; realized: bigint; dividends: bigint };
export type MarkedPosition = Position & { quote: ManualQuote | null; value: bigint | null; unrealized: bigint | null; stale: boolean };
export type Ledger = {
  cash: bigint; deposits: bigint; withdrawals: bigint; realized: bigint; dividends: bigint; accountFees: bigint;
  holdings: MarkedPosition[]; knownValue: bigint; totalValue: bigint | null; unrealized: bigint | null; totalGain: bigint | null;
};
export function buildLedger(transactions: readonly Transaction[], quotes: readonly ManualQuote[], today: string): Ledger {
  let cash=0n,deposits=0n,withdrawals=0n,realized=0n,dividends=0n,accountFees=0n;
  let previousOrdinal=0,previousDate="";
  const positions=new Map<string,Position>();
  const byQuote=new Map<string,ManualQuote>();
  for (const q of quotes) {
    positive(decimal(q.price));
    if (q.quoted_on>today || byQuote.has(q.reference_id)) throw new Error("PORTFOLIO_INVALID_QUOTE");
    byQuote.set(q.reference_id,q);
  }
  for(const tx of transactions) {
    if(tx.ordinal!==previousOrdinal+1 || tx.occurred_on<previousDate || tx.occurred_on>today) throw new Error("PORTFOLIO_ORDER");
    previousOrdinal=tx.ordinal; previousDate=tx.occurred_on;
    const fee=nonnegative(decimal(tx.fee));
    if(tx.kind==="deposit" || tx.kind==="withdrawal" || tx.kind==="fee") {
      const amount=positive(parseField(tx.amount));
      if(tx.reference_id!==null||tx.quantity!==null||tx.unit_price!==null||fee!==0n) throw new Error("PORTFOLIO_INVALID");
      if(tx.kind==="deposit"){deposits+=amount;cash+=amount;}
      else if(tx.kind==="withdrawal"){withdrawals+=amount;cash-=amount;}
      else {accountFees+=amount;cash-=amount;}
    } else {
      if(!tx.reference_id||!tx.instrument||tx.instrument.id!==tx.reference_id) throw new Error("PORTFOLIO_MISSING_INSTRUMENT");
      let p=positions.get(tx.reference_id);
      if(!p) {p={instrument:tx.instrument,shares:0n,basis:0n,realized:0n,dividends:0n};positions.set(tx.reference_id,p);}
      if(tx.kind==="dividend") {
        const amount=positive(parseField(tx.amount));
        if(tx.quantity!==null||tx.unit_price!==null||fee>amount) throw new Error("PORTFOLIO_INVALID");
        const net=amount-fee; p.dividends+=net; dividends+=net; cash+=net;
      } else {
        const quantity=positive(parseField(tx.quantity)); const price=positive(parseField(tx.unit_price));
        if(tx.amount!==null) throw new Error("PORTFOLIO_INVALID");
        const gross=positive(multiply(quantity,price));
        if(tx.kind==="buy") {
          cash-=gross+fee; p.shares+=quantity; p.basis+=gross+fee;
        } else if(tx.kind==="sell") {
          if(quantity>p.shares||fee>gross) throw new Error("PORTFOLIO_OVERSELL");
          const basis=quantity===p.shares?p.basis:roundDiv(p.basis*quantity,p.shares);
          p.shares-=quantity;p.basis-=basis;
          const pnl=gross-fee-basis;realized+=pnl;p.realized+=pnl;cash+=gross-fee;
        } else throw new Error("PORTFOLIO_INVALID");
      }
    }
    if(cash<0n) throw new Error("PORTFOLIO_CASH");
  }
  const todayMs=Date.parse(today+"T00:00:00Z");
  const holdings: MarkedPosition[]=[];
  let knownValue=cash,unrealized=0n,missing=false;
  for(const p of positions.values()) {
    if(p.shares===0n) continue;
    const q=byQuote.get(p.instrument.id)??null;
    const value=q?multiply(p.shares,decimal(q.price)):null;
    const pnl=value===null?null:value-p.basis;
    if(value===null||pnl===null) missing=true;
    else {knownValue+=value;unrealized+=pnl;}
    holdings.push({...p,quote:q,value,unrealized:pnl,stale:q!==null&&todayMs-Date.parse(q.quoted_on+"T00:00:00Z")>7*86_400_000});
  }
  const totalGain=missing?null:knownValue+withdrawals-deposits;
  // Accounting identity: this catches divergence between cash flows and basis calculations.
  if(totalGain!==null&&totalGain!==realized+dividends-accountFees+unrealized) throw new Error("PORTFOLIO_ACCOUNTING_MISMATCH");
  return {cash,deposits,withdrawals,realized,dividends,accountFees,holdings,knownValue,totalValue:missing?null:knownValue,unrealized:missing?null:unrealized,totalGain};
}

/** Descriptive gain / total contributions since start, not IRR, not annualized. */
export function simpleReturnPct(gain: string | null, contributions: string): string | null {
  if(gain===null||decimal(contributions)<=0n) return null;
  return decimalString(roundDiv(decimal(gain)*100n*SCALE,decimal(contributions)));
}

/** Locale/currency presentation without converting large balances to IEEE-754 numbers. */
export function formatPortfolioMoney(value: string | bigint | null, currency: Currency, locale: string): string {
  if(value===null) return "—";
  const x=typeof value==="bigint"?value:decimal(value);
  const places=currency==="XOF"?0:2;
  const divisor=10n**BigInt(8-places);
  const minor=roundDiv(x,divisor), scale=10n**BigInt(places);
  const abs=minor<0n?-minor:minor;
  const integer=abs/scale;
  const sign=minor<0n;
  const input=sign?(integer===0n?-0:-integer):integer;
  const fraction=(abs%scale).toString().padStart(places,"0");
  const format=new Intl.NumberFormat(locale,{style:"currency",currency,minimumFractionDigits:places,maximumFractionDigits:places});
  return format.formatToParts(input).map(part=>part.type==="fraction"?fraction:part.value).join("");
}
