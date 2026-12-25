/**
 * Rubrique immobilier — plateformes suivies et extraction des pages de projets
 * (module PUR, testé). Seules les pages PUBLIQUES sont lues ; aucun compte n'est utilisé.
 */

export const REAL_ESTATE_PLATFORMS = ["bricks", "tantiem"] as const;
export type RealEstatePlatform = (typeof REAL_ESTATE_PLATFORMS)[number];

export interface PlatformInfo {
  id: RealEstatePlatform;
  name: string;
  /** Site officiel de la plateforme. */
  website: string;
  /** Lien de parrainage de l'éditeur (signalé comme tel à chaque affichage). */
  referralUrl: string;
  /** Agrément AMF de prestataire de services de financement participatif (PSFP). */
  amfNumber: string;
  amfDate: string; // AAAA-MM-JJ
  amfRegisterUrl: string;
  productType: "obligations" | "immobilier_fractionne";
  /** Page publique qui liste les projets, et forme des adresses de projet. */
  listingUrl: string;
  projectUrlPattern: RegExp;
}

/** Agréments vérifiés le 24/12/2026 sur les listes blanches de l'AMF. */
export const PLATFORMS: Record<RealEstatePlatform, PlatformInfo> = {
  bricks: {
    id: "bricks",
    name: "Bricks.co",
    website: "https://www.bricks.co/",
    referralUrl: "https://app.bricks.co/sign-up/MEMKAM59",
    amfNumber: "FP-2023-8",
    amfDate: "2023-06-30",
    amfRegisterUrl: "https://www.amf-france.org/fr/espace-epargnants/proteger-son-epargne/listes-blanches/psfp/bricks-sas",
    productType: "obligations",
    listingUrl: "https://www.bricks.co/",
    projectUrlPattern: /^https:\/\/www\.bricks\.co\/fr\/projects\/[0-9a-f-]{36}$/,
  },
  tantiem: {
    id: "tantiem",
    name: "Tantiem",
    website: "https://www.tantiem.com/",
    referralUrl: "https://app.tantiem.com/invite/q8kcz",
    amfNumber: "FP-2025-03",
    amfDate: "2025-10-29",
    amfRegisterUrl: "https://www.amf-france.org/fr/espace-epargnants/proteger-son-epargne/listes-blanches/psfp/tantiem",
    productType: "immobilier_fractionne",
    listingUrl: "https://www.tantiem.com/investissements",
    projectUrlPattern: /^https:\/\/www\.tantiem\.com\/investissements\/[a-z0-9-]+$/,
  },
};

/** Adresses de projets trouvées dans une page de liste (absolues, sans doublon, sans paramètres). */
export function extractProjectUrls(html: string, platform: PlatformInfo, max = 20): string[] {
  const out: string[] = [];
  const re = /href\s*=\s*["']([^"'#\s>]+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null && out.length < max) {
    let url: URL;
    try {
      url = new URL(m[1]!, platform.listingUrl);
    } catch {
      continue;
    }
    url.search = "";
    url.hash = "";
    const clean = url.toString().replace(/\/$/, "");
    if (platform.projectUrlPattern.test(clean) && !out.includes(clean)) out.push(clean);
  }
  return out;
}

/** Texte lisible d'une page HTML (scripts, styles et balises retirés), tronqué. */
export function htmlToText(html: string, maxChars = 12_000): string {
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&euro;/g, "€")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
  return text.length > maxChars ? text.slice(0, maxChars) : text;
}

/** Politique conservatrice : tout Disallow d’un groupe applicable est respecté.
 * Prend en compte les groupes multi-agents, wildcard et ancre finale.
 * Les Allow n’annulent pas une interdiction (on préfère ne pas collecter).
 */
export function isDisallowed(robotsTxt: string, path: string): boolean {
  let agents:string[]=[];let rulesStarted=false;
  const disallow:string[]=[];
  for(const raw of robotsTxt.split(/\r?\n/)){
    const line=raw.replace(/#.*/,"").trim();
    if(!line)continue;
    const m=/^([a-z-]+)\s*:\s*(.*)$/i.exec(line);
    if(!m)continue;
    const key=m[1]!.toLowerCase(),value=m[2]!.trim();
    if(key==="user-agent"){
      if(rulesStarted){agents=[];rulesStarted=false;}
      agents.push(value.toLowerCase());
      continue;
    }
    if(key==="allow"||key==="disallow"){
      rulesStarted=true;
      if(key==="disallow"&&value&&agents.some(a=>a==="*"||a==="aureviahorizonbot"||a.startsWith("aureviahorizonbot/")))disallow.push(value);
    }
  }
  // Motif glob borné (ni regex arbitraire, ni backtracking exponentiel).
  function glob(pattern:string,value:string):boolean{
    let i=0,j=0,star=-1,matched=0;
    while(i<value.length){
      if(j<pattern.length&&pattern[j]!=="*"&&pattern[j]===value[i]){i++;j++;}
      else if(pattern[j]==="*"){star=j++;matched=i;}
      else if(star>=0){j=star+1;i=++matched;}
      else return false;
    }
    while(pattern[j]==="*")j++;
    return j===pattern.length;
  }
  return disallow.some(rule=>{
    if(rule.length>2048||path.length>2048)return true;
    const anchored=rule.endsWith("$"), body=anchored?rule.slice(0,-1):rule+"*";
    return glob(body,path);
  });
}
