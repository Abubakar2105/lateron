import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

// SEO crawlers + all AI bots: allowed on public pages, kept out of
// session-gated app areas and API endpoints (no indexable content there).
const contentDisallow = ["/dashboard", "/project", "/api"];

// AI crawler stance: ALLOW ALL.
// No AI crawler is blocked — retrieval/citation bots and training bots alike
// follow the same content rules as regular SEO crawlers. This maximizes
// Lateron's reach across AI answers and search surfaces.
export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl();
  return {
    rules: [
      // All crawlers (SEO, retrieval, and training AI bots): same rules.
      {
        userAgent: "*",
        allow: "/",
        disallow: contentDisallow,
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
