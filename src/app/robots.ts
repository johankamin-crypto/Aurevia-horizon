import type { MetadataRoute } from "next";
import { optionalServerEnv } from "@/lib/env.server";
import { publicEnv } from "@/lib/env.public";
import { absoluteUrl, isIndexableHost, PRIVATE_PREFIXES } from "@/lib/seo";

/** robots.txt : fermé en préproduction, ouvert aux seules pages publiques sur le domaine définitif. */
export default function robots(): MetadataRoute.Robots {
  if (!isIndexableHost(publicEnv.appUrl) || optionalServerEnv("PUBLIC_INDEXING_ENABLED")!=="true") {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: PRIVATE_PREFIXES.map((p) => `${p}`) }],
    sitemap: absoluteUrl(publicEnv.appUrl, "/sitemap.xml"),
  };
}
