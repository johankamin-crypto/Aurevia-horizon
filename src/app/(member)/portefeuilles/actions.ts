"use server";
import { z } from "zod";
import { createHash } from "node:crypto";
import { parsePortfolioCsv,PORTFOLIO_IMPORT_MAX_SIZE } from "@/lib/portfolios/csv";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/connectors/rate-limit";
import { portfoliosEnabled } from "@/lib/portfolios/enabled";

const idSchema=z.uuid();
const dateSchema=z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const decimalSchema=z.string().trim().regex(/^\d{1,10}(?:[.,]\d{1,8})?$/).transform(v=>v.replace(",","."));
const optionalDecimal=z.union([z.literal("").transform(()=>null),decimalSchema]);
const optionalId=z.union([z.literal("").transform(()=>null),idSchema]);
const errorStatuses:Record<string,string>={
  PORTFOLIO_FORBIDDEN:"forbidden",PORTFOLIO_PLAN_LIMIT:"plan",PORTFOLIO_TRANSACTION_LIMIT:"limit",PORTFOLIO_INVALID:"invalid",
  PORTFOLIO_ORDER:"order",PORTFOLIO_CASH:"cash",PORTFOLIO_OVERSELL:"oversell",PORTFOLIO_CURRENCY_MISMATCH:"currency",
  PORTFOLIO_QUOTE_OLDER:"older",PORTFOLIO_DUPLICATE_ID:"duplicate",PORTFOLIO_INSTRUMENT_UNAVAILABLE:"instrument",
};
function status(error:{message:string;code?:string}|null) {
  if(!error) return "saved";
  return errorStatuses[error.message]??(error.code?.startsWith("22")||error.code?.startsWith("23")?"invalid":"generic");
}
function target(id: string|null, message:string):never {
  revalidatePath("/dashboard");revalidatePath("/portefeuilles");
  if(id) revalidatePath(`/portefeuilles/${id}`);
  redirect(id?`/portefeuilles/${id}?status=${message}`:`/portefeuilles?status=${message}`);
}
async function guard() {
  const {profile}=await requireUser("/portefeuilles");
  if(!portfoliosEnabled()) redirect("/portefeuilles");
  if(!(await rateLimit("journalWrite",profile.id)).allowed) target(null,"limit");
}
function portfolioId(form:FormData):string {
  const id=idSchema.safeParse(form.get("portfolio"));
  if(!id.success) target(null,"invalid");
  return id.data;
}
const formText=(form:FormData,k:string)=>typeof form.get(k)==="string"?String(form.get(k)):"";
export async function createPortfolio(form:FormData) {
  await guard();
  const parsed=z.object({id:idSchema,name:z.string().trim().min(1).max(80),wrapper:z.enum(["pea","cto","brvm","other"]),currency:z.enum(["EUR","USD","XOF"])}).safeParse({
    id:formText(form,"id"),name:formText(form,"name"),wrapper:formText(form,"wrapper"),currency:formText(form,"currency"),
  });
  if(!parsed.success) target(null,"invalid");
  const v=parsed.data;
  const db=await createSupabaseServerClient();
  const {error}=await db.rpc("portfolio_create_v1",{p_id:v.id,p_name:v.name,p_wrapper:v.wrapper,p_currency:v.currency});
  return target(error?null:v.id,status(error));
}
export async function recordPortfolioTransaction(form:FormData) {
  await guard();
  const portfolio=portfolioId(form);
  const parsed=z.object({id:idSchema,date:dateSchema,kind:z.enum(["buy","sell","deposit","withdrawal","dividend","fee"]),
    reference:optionalId,quantity:optionalDecimal,price:optionalDecimal,amount:optionalDecimal,fee:decimalSchema,
  }).safeParse({
    id:formText(form,"id"),date:formText(form,"date"),kind:formText(form,"kind"),reference:formText(form,"reference"),
    quantity:formText(form,"quantity"),price:formText(form,"price"),amount:formText(form,"amount"),fee:formText(form,"fee")||"0",
  });
  if(!parsed.success) target(portfolio,"invalid");
  const v=parsed.data;
  const db=await createSupabaseServerClient();
  const {error}=await db.rpc("portfolio_record_v1",{
    p_id:v.id,p_portfolio:portfolio,p_occurred_on:v.date,p_kind:v.kind,p_reference:v.reference,
    p_quantity:v.quantity,p_unit_price:v.price,p_amount:v.amount,p_fee:v.fee,
  });
  return target(portfolio,status(error));
}
export async function setPortfolioQuote(form:FormData) {
  await guard();
  const portfolio=portfolioId(form);
  const parsed=z.object({reference:idSchema,price:decimalSchema,date:dateSchema,source:z.string().trim().min(2).max(200)})
    .safeParse({reference:formText(form,"reference"),price:formText(form,"price"),date:formText(form,"date"),source:formText(form,"source")});
  if(!parsed.success) target(portfolio,"invalid");
  const v=parsed.data;
  const db=await createSupabaseServerClient();
  const {error}=await db.rpc("portfolio_set_quote_v1",{p_portfolio:portfolio,p_reference:v.reference,p_price:v.price,p_date:v.date,p_source:v.source});
  return target(portfolio,status(error));
}
export async function deleteLatestPortfolioTransaction(form:FormData) {
  await guard();
  const portfolio=portfolioId(form);
  const id=idSchema.safeParse(form.get("id"));
  if(!id.success||form.get("confirm")!=="yes") target(portfolio,"invalid");
  const db=await createSupabaseServerClient();
  const {error}=await db.rpc("portfolio_delete_latest_v1",{p_portfolio:portfolio,p_id:id.data});
  return target(portfolio,status(error));
}
export async function deletePortfolio(form:FormData) {
  await guard();
  const portfolio=portfolioId(form);
  if(form.get("confirm")!=="yes") target(portfolio,"invalid");
  const db=await createSupabaseServerClient();
  const {error}=await db.rpc("portfolio_delete_v1",{p_portfolio:portfolio});
  return target(error?portfolio:null,status(error));
}

/** Deterministic id for a missing CSV id; same exact file/row/portfolio can be replayed safely. */
function importId(portfolio:string,fileText:string,index:number):string {
  const b=createHash("sha256").update(portfolio).update("|").update(fileText).update("|").update(String(index)).digest().subarray(0,16);
  b[6]=(b[6]!&0x0f)|0x40;b[8]=(b[8]!&0x3f)|0x80;
  const h=b.toString("hex");return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
}
export async function importPortfolioCsv(form:FormData) {
  await guard();
  const portfolio=portfolioId(form),file=form.get("file");
  if(!(file instanceof File)||file.size<1||file.size>PORTFOLIO_IMPORT_MAX_SIZE||form.get("confirm")!=="yes") target(portfolio,"invalid");
  const contents=await file.text();
  let rows;
  try {rows=parsePortfolioCsv(contents).map((row,index)=>({...row,id:row.id??importId(portfolio,contents,index)}));}
  catch {target(portfolio,"invalid");}
  const db=await createSupabaseServerClient();
  const {error}=await db.rpc("portfolio_import_v1",{p_portfolio:portfolio,p_rows:rows});
  return target(portfolio,status(error));
}
