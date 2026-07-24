import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";


const contentDisallow = ["/dashboard", "/project", "/api"];


export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl();
  return {
    rules: [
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
