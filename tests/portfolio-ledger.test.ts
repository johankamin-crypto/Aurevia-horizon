import {test} from "node:test";
import assert from "node:assert/strict";
import {buildLedger,decimal,decimalString,formatPortfolioMoney,multiply,simpleReturnPct,type Transaction,type Instrument,type ManualQuote} from "../src/lib/portfolios/ledger.ts";
import {exportPortfolioTransactions} from "../src/lib/portfolios/csv.ts";
import {portfolioLabels} from "../src/lib/portfolios/labels.ts";
const instrument:Instrument={id:"ref",name:"Test instrument",ticker:"TEST",isin:null,market:"EU"};
const other:Instrument={id:"other",name:"Second",ticker:"SECOND",isin:null,market:"EU"};
const date="2026-01-01",today="2026-12-26";
function tx(ordinal:number, kind:Transaction["kind"], extra:Partial<Transaction>):Transaction {
  return {id:String(ordinal),ordinal,kind,occurred_on:date,reference_id:null,quantity:null,unit_price:null,amount:null,fee:"0",instrument:null,...extra};
}
function trade(n:number,k:"buy"|"sell",qty:string,price:string,fee="0",ref=instrument) {
  return tx(n,k,{reference_id:ref.id,instrument:ref,quantity:qty,unit_price:price,fee});
}
function quote(ref=instrument,price="100",quoted_on=today):ManualQuote {
  return {reference_id:ref.id,price,quoted_on,source_label:"User declaration only"};
}
const accounting=[
  tx(1,"deposit",{amount:"1000"}),trade(2,"buy","10","50","5"),
  trade(3,"buy","5","80","1"),trade(4,"sell","4","100","2"),
  tx(5,"dividend",{reference_id:instrument.id,instrument,amount:"20",fee:"2"}),
  tx(6,"fee",{amount:"10"}),tx(7,"withdrawal",{amount:"100"}),
];

test("portfolio decimal precision, half-up multiplication and signs",()=>{
  assert.equal(decimalString(decimal("100.00000001")),"100.00000001");
  assert.equal(decimalString(multiply(decimal("0.00000001"),decimal("0.5"))),"0.00000001");
  assert.equal(decimalString(multiply(decimal("123456789.12345678"),decimal("10"))),"1234567891.2345678");
  assert.throws(()=>decimal("NaN"));assert.throws(()=>decimal("1e3"));assert.throws(()=>decimal("1.123456789"));
});
test("portfolio full accounting identity including fees, dividend, deposits and withdrawal",()=>{
  const result=buildLedger(accounting,[quote()],today);
  assert.equal(result.cash,decimal("400"));
  assert.equal(result.holdings[0]?.shares,decimal("11"));
  assert.equal(result.holdings[0]?.basis,decimal("664.4"));
  assert.equal(result.realized,decimal("156.4"));
  assert.equal(result.unrealized,decimal("435.6"));
  assert.equal(result.dividends,decimal("18"));
  assert.equal(result.accountFees,decimal("10"));
  assert.equal(result.totalValue,decimal("1500"));
  assert.equal(result.totalGain,decimal("600"));
  assert.equal(simpleReturnPct("600","1000"),"60");
  assert.equal(simpleReturnPct("20","0"),null);
});
test("portfolio missing prices do not become zero or claimed total",()=>{
  const result=buildLedger([...accounting,trade(8,"buy","1","20","0",other)],[quote()],today);
  assert.equal(result.cash,decimal("380"));
  assert.equal(result.knownValue,decimal("1480"));
  assert.equal(result.totalValue,null);
  assert.equal(result.totalGain,null);
  assert.equal(result.unrealized,null);
  assert.equal(result.holdings.find(h=>h.instrument.id===other.id)?.value,null);
});
test("portfolio stale quote explicit; future and duplicate quotes refused",()=>{
  assert.equal(buildLedger(accounting,[quote(instrument,"100","2026-12-18")],today).holdings[0]?.stale,true);
  assert.equal(buildLedger(accounting,[quote(instrument,"100","2026-12-19")],today).holdings[0]?.stale,false);
  assert.throws(()=>buildLedger(accounting,[quote(instrument,"100","2026-12-27")],today),/INVALID_QUOTE/);
  assert.throws(()=>buildLedger(accounting,[quote(),quote()],today),/INVALID_QUOTE/);
});
test("portfolio oversell, negative cash, future and out-of-order invalid",()=>{
  assert.throws(()=>buildLedger([trade(1,"buy","1","50")],[],today),/CASH/);
  assert.throws(()=>buildLedger([...accounting,trade(8,"sell","12","100")],[],today),/OVERSELL/);
  assert.throws(()=>buildLedger([tx(2,"deposit",{amount:"10"})],[],today),/ORDER/);
  assert.throws(()=>buildLedger([tx(1,"deposit",{amount:"10",occurred_on:"2027-01-01"})],[],today),/ORDER/);
});
test("portfolio fractional cost allocation rounds at 8 decimals and final sale clears basis",()=>{
  const result=buildLedger([tx(1,"deposit",{amount:"100"}),
    trade(2,"buy","3","0.33333333","0.00000001"),
    trade(3,"sell","1","0.5"),trade(4,"sell","1","0.5"),trade(5,"sell","1","0.5")],[],today);
  assert.equal(result.holdings.length,0);
  assert.equal(result.totalValue,decimal("100.5"));
  assert.equal(result.realized,decimal("0.5"));
});
test("portfolio large currency amounts formatted without precision loss",()=>{
  assert.equal(formatPortfolioMoney("123456789012345678901.129","USD","en-US"),"$123,456,789,012,345,678,901.13");
  assert.match(formatPortfolioMoney("-0.01","EUR","fr-FR"),/-0,01/);
  assert.equal(formatPortfolioMoney(null,"XOF","fr-FR"),"—");
});
test("portfolio CSV retains transaction fields and neutralizes spreadsheet formulas",()=>{
  const ref={...instrument,name:'=HYPERLINK("https://example.test")'};
  const csv=exportPortfolioTransactions([trade(1,"buy","0.5","10","0",ref)],"EUR");
  assert.match(csv,/reference_id/);assert.match(csv,/"'=HYPERLINK\(""https:\/\/example\.test""\)"/);assert.match(csv,/"EUR"/);
});
test("portfolio labels available in all three languages",()=>{
  assert.equal(portfolioLabels("fr").title,"Mes portefeuilles");
  assert.equal(portfolioLabels("es").kinds.sell,"Venta");
  assert.deepEqual(Object.keys(portfolioLabels("en")),Object.keys(portfolioLabels("fr")));
});
test("portfolio CSV parses exact export format, rejects invalid/duplicate identifiers, no formula evaluation",async()=>{
  const {parsePortfolioCsv}=await import("../src/lib/portfolios/csv.ts");
  const id="a7260000-0000-4000-8000-000000000031";
  const ref={...instrument,id:"a7260000-0000-4000-8000-000000000011",name:'Comma, "quotes"'};
  const row={...trade(1,"buy","0.5","10","0",ref),id};
  const csv=exportPortfolioTransactions([row],"EUR");
  assert.deepEqual(parsePortfolioCsv(csv),[{id,date,kind:"buy",reference_id:ref.id,quantity:"0.5",unit_price:"10",amount:null,fee:"0",currency:"EUR"}]);
  assert.throws(()=>parsePortfolioCsv(exportPortfolioTransactions([row,row],"EUR")),/CSV_INVALID/);
  assert.throws(()=>parsePortfolioCsv("a,b\n1,2"),/CSV_HEADER/);
  assert.throws(()=>parsePortfolioCsv(csv.replace('"0.5"','"0.5.1"')),/CSV_DECIMAL/);
});
