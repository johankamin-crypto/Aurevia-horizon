import type { MetadataRoute } from "next";
import { optionalServerEnv } from "@/lib/env.server";
import { publicEnv } from "@/lib/env.public";
import { LEGAL_UPDATED_AT } from "@/lib/legal/identity";
import { absoluteUrl, isIndexableHost, PUBLIC_PATHS } from "@/lib/seo";

const LEGAL = new Set<string>(["/mentions-legales", "/cgv", "/confidentialite"]);

/** Plan du site : pages publiques uniquement ; vide tant que le domaine définitif n'est pas branché. */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!isIndexableHost(publicEnv.appUrl) || optionalServerEnv("PUBLIC_INDEXING_ENABLED")!=="true") return [];
  return PUBLIC_PATHS.map((path) => ({
    url: absoluteUrl(publicEnv.appUrl, path),
    lastModified: LEGAL.has(path) ? new Date(`${LEGAL_UPDATED_AT}T00:00:00Z`) : undefined,
    changeFrequency: LEGAL.has(path) ? "yearly" : path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : LEGAL.has(path) ? 0.3 : 0.7,
  }));
}
