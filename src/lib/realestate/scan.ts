import "server-only";
import { generateText, Output } from "ai";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { captureError } from "@/lib/connectors/monitoring";
import { findPrescriptiveTerms } from "@/lib/domain/compliance";
import { realEstateScanEnabled } from "@/lib/agent/availability";
import { AGENT_MODEL } from "@/lib/agent/config";
import { PLATFORMS, REAL_ESTATE_PLATFORMS, extractProjectUrls, htmlToText, isDisallowed, type PlatformInfo } from "./sources";
import { buildDraftInstructions, projectDraftSchema } from "./draft";

/*
 * Robot de repérage des projets immobiliers.
 *  - lit uniquement les pages publiques des plateformes, en respectant robots.txt ;
 *  - ne traite que les adresses jamais vues (anti-doublon en base sur source_url) ;
 *  - fait rédiger un brouillon factuel par l'IA (Vercel AI Gateway) ;
 *  - n'écrit QUE des brouillons : la publication reste une décision de l'administrateur.
 */

const USER_AGENT = "AureviaHorizonBot/1.0 (+https://aurevia-horizon.vercel.app)";
const FETCH_TIMEOUT_MS = 15_000;

export interface ScanResult {
  platform: string;
  found: number;
  drafted: number;
  ignored: number;
  errors: number;
  skippedByRobots: boolean;
}

async function fetchText(url: string): Promise<string | null> {
  const target=new URL(url);
  if(target.protocol!=="https:"||!["www.bricks.co","www.tantiem.com"].includes(target.hostname)||target.username||target.password||target.port)return null;
  const res = await fetch(url, {
    headers: { "user-agent": USER_AGENT, accept: "text/html,text/plain" },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    redirect: "error",
    cache: "no-store",
  });
  if (!res.ok || !res.body) return null;
  const reader=res.body.getReader(), chunks:Uint8Array[]=[];let total=0;
  try {
    while(true){const {done,value}=await reader.read();if(done)break;
      total+=value.byteLength;if(total>1_000_000){await reader.cancel();return null;}chunks.push(value);}
  }finally{reader.releaseLock();}
  return Buffer.concat(chunks).toString("utf8");
}

async function robotsAllows(platform: PlatformInfo, urls: string[]): Promise<boolean> {
  try {
    const origin = new URL(platform.listingUrl).origin;
    const robots = await fetchText(`${origin}/robots.txt`);
    if (!robots) return false;
    return urls.every((u) => !isDisallowed(robots, new URL(u).pathname));
  } catch {
    return false;
  }
}

async function scanPlatform(platform: PlatformInfo, maxNew: number): Promise<ScanResult> {
  const result: ScanResult = { platform: platform.id, found: 0, drafted: 0, ignored: 0, errors: 0, skippedByRobots: false };
  const db = createSupabaseAdminClient();

  if (!(await robotsAllows(platform, [platform.listingUrl]))) {
    result.skippedByRobots = true;
    return result;
  }
  const listing = await fetchText(platform.listingUrl);
  if (!listing) {
    result.errors += 1;
    return result;
  }
  const urls = extractProjectUrls(listing, platform);
  result.found = urls.length;
  if (urls.length === 0) return result;

  const { data: known, error: knownError } = await db.from("real_estate_projects").select("source_url").in("source_url", urls);
  if (knownError) throw knownError;
  const seen = new Set((known ?? []).map((r: { source_url: string }) => r.source_url));
  const fresh = urls.filter((u) => !seen.has(u)).slice(0, maxNew);
  if (fresh.length && !(await robotsAllows(platform, fresh))) {
    result.skippedByRobots = true;
    return result;
  }

  for (const url of fresh) {
    try {
      const html = await fetchText(url);
      const text = html ? htmlToText(html) : "";
      if (text.length < 200) {
        result.ignored += 1;
        continue;
      }
      const { output } = await generateText({
        model: AGENT_MODEL,
        instructions: buildDraftInstructions(platform),
        prompt: `Adresse de la page : ${url}\n\nContenu de la page :\n${text}`,
        output: Output.object({ schema: projectDraftSchema }),
        temperature: 0.1,
        maxOutputTokens: 900,
        maxRetries: 1,
        abortSignal: AbortSignal.timeout(30_000),
      });

      const risks = output.risks.map((r) => r.trim()).filter(Boolean);
      const corpus = [output.title, output.summary, output.announcedRate ?? "", ...risks].join(" ");
      const { error } = await db.from("real_estate_projects").insert({
        platform: platform.id,
        source_url: url,
        title: output.title.trim() || url,
        location: output.location,
        asset_type: output.assetType,
        product_type: platform.productType,
        announced_rate: output.announcedRate,
        duration: output.duration,
        min_ticket: output.minTicket,
        summary: output.summary.trim() || "—",
        risks,
        flagged: findPrescriptiveTerms(corpus).length > 0,
        // Une page qui n'est pas un projet est mémorisée comme « refusée » : elle n'est plus jamais retraitée
        status: output.isProject ? "draft" : "rejected",
      });
      if (error && error.code !== "23505") throw error;
      if (output.isProject) result.drafted += 1;
      else result.ignored += 1;
    } catch (error) {
      result.errors += 1;
      captureError(error, { where: "realEstateScan", platform: platform.id });
    }
  }
  return result;
}

export async function runRealEstateScan(maxNewPerPlatform = 2): Promise<ScanResult[]> {
  if (!realEstateScanEnabled()) return [];
  const results: ScanResult[] = [];
  for (const id of REAL_ESTATE_PLATFORMS) {
    try {
      results.push(await scanPlatform(PLATFORMS[id], maxNewPerPlatform));
    } catch (error) {
      captureError(error, { where: "realEstateScan", platform: id });
      results.push({ platform: id, found: 0, drafted: 0, ignored: 0, errors: 1, skippedByRobots: false });
    }
  }
  return results;
}
