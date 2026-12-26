import type { Currency, Transaction } from "./ledger.ts";

/** Spreadsheet-safe quoted CSV. Raw descriptive strings may never become formulas. */
const cell=(value: string|number|null): string=>{
  const raw=value===null?"":String(value);
  const safe=/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(raw)?"'"+raw:raw;
  return '"'+safe.replace(/"/g,'""')+'"';
};
export function exportPortfolioTransactions(rows:readonly Transaction[],currency:Currency):string {
  const headers=["id","date","kind","reference_id","ticker","isin","name","quantity","unit_price","amount","fees","currency"];
  return [headers.map(cell).join(","),...rows.map(r=>[
    r.id,r.occurred_on,r.kind,r.reference_id,r.instrument?.ticker??null,r.instrument?.isin??null,r.instrument?.name??null,
    r.quantity,r.unit_price,r.amount,r.fee,currency
  ].map(cell).join(","))].join("\r\n")+"\r\n";
}

const HEADER=["id","date","kind","reference_id","ticker","isin","name","quantity","unit_price","amount","fees","currency"];
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const dec=/^\d{1,10}(?:\.\d{1,8})?$/;
const kinds=["deposit","withdrawal","buy","sell","dividend","fee"] as const;
export type ImportRow={id:string|null;date:string;kind:Transaction["kind"];reference_id:string|null;quantity:string|null;unit_price:string|null;amount:string|null;fee:string;currency:Currency};
export const PORTFOLIO_IMPORT_MAX_ROWS=100;
export const PORTFOLIO_IMPORT_MAX_SIZE=256_000;

/** Strict CSV reader: comma delimiter, optional double quotes, doubled quote escape, CRLF or LF.
 * Reject malformed input; ignored display fields are never trusted for instrument identity.
 */
export function parsePortfolioCsv(input:string): ImportRow[] {
  if(input.length>PORTFOLIO_IMPORT_MAX_SIZE) throw new Error("CSV_LIMIT");
  const source=input.replace(/^\uFEFF/,"");
  const rows:string[][]=[];
  let row:string[]=[],field="",quoted=false,closed=false;
  const flushField=()=>{if(field.length>600) throw new Error("CSV_INVALID");row.push(field);field="";closed=false;};
  const flushRow=()=>{flushField();if(row.some(v=>v!=="")) rows.push(row);row=[];if(rows.length>PORTFOLIO_IMPORT_MAX_ROWS+1) throw new Error("CSV_LIMIT");};
  for(let i=0;i<source.length;i++) {
    const char=source[i]!;
    if(quoted) {
      if(char==='"'){if(source[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}
      else field+=char;
      continue;
    }
    if(closed&&char!==","&&char!=="\r"&&char!=="\n") throw new Error("CSV_INVALID");
    if(char==='"'){if(field.length||closed)throw new Error("CSV_INVALID");quoted=true;}
    else if(char===",")flushField();
    else if(char==="\r"||char==="\n"){if(char==="\r"&&source[i+1]==="\n")i++;flushRow();}
    else field+=char;
  }
  if(quoted)throw new Error("CSV_INVALID");
  if(field.length||row.length||closed)flushRow();
  if(rows.length<2||rows[0]?.join(",")!==HEADER.join(","))throw new Error("CSV_HEADER");
  const seen=new Set<string>();
  const nonempty=(v:string|undefined)=>v?.trim()||null;
  const normalized=(v:string|undefined)=>{
    const x=nonempty(v);if(x!==null&&!dec.test(x))throw new Error("CSV_DECIMAL");return x;
  };
  return rows.slice(1).map(r=>{
    if(r.length!==HEADER.length)throw new Error("CSV_INVALID");
    const id=nonempty(r[0]),date=nonempty(r[1]),kind=nonempty(r[2]),reference_id=nonempty(r[3]);
    const currency=nonempty(r[11]);
    if((id!==null&&(!uuid.test(id)||seen.has(id)))||(reference_id!==null&&!uuid.test(reference_id))||date===null||!/^\d{4}-\d{2}-\d{2}$/.test(date)||
      kind===null||!kinds.includes(kind as Transaction["kind"])||!["EUR","USD","XOF"].includes(currency??""))throw new Error("CSV_INVALID");
    if(id)seen.add(id);
    return {id,date,kind:kind as Transaction["kind"],reference_id,quantity:normalized(r[7]),unit_price:normalized(r[8]),amount:normalized(r[9]),fee:normalized(r[10])??"0",currency:currency as Currency};
  });
}
