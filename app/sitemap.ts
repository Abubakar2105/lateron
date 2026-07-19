import type { MetadataRoute } from "next";
import { getSiteUrl, contentUpdated } from "@/lib/site";
import { ALTERNATIVES } from "@/lib/alternatives";

// Only public, crawlable routes belong here. The dashboard, project, and API
// routes sit behind Kinde auth (see middleware `publicPaths`) — crawlers can't
// reach them, so listing them would only advertise dead-end URLs. Public,
// indexable surfaces today: the landing page, the /alternatives hub, and one
// page per competitor (/alternatives/[slug]).
//
// `lastModified` uses real content dates (lib/site.ts CONTENT_UPDATED), not
// `new Date()` — stamping every build as freshly modified is a recency signal
// crawlers learn to distrust. Competitor pages carry the hub's date since they
// share a template and data source.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();

  return [
    {
      url: base,
      lastModified: contentUpdated("/"),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${base}/alternatives`,
      lastModified: contentUpdated("/alternatives"),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    ...ALTERNATIVES.map((a) => ({
      url: `${base}/alternatives/${a.slug}`,
      lastModified: contentUpdated("/alternatives"),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
