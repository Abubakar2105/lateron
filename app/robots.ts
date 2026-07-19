import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

// SEO crawlers + retrieval/citation AI bots: allowed on public pages, kept out
// of session-gated app areas and API endpoints (no indexable content there).
const contentDisallow = ["/dashboard", "/project", "/api"];

// AI crawler stance: SPLIT.
//   - Allow bots that RETRIEVE and CITE (they surface Lateron in AI answers and
//     send referral traffic): OAI-SearchBot, ChatGPT-User, PerplexityBot,
//     Perplexity-User, ClaudeBot, Claude-User/Claude-SearchBot.
//   - Block bots that crawl only to TRAIN models (no citation, no traffic):
//     GPTBot, Google-Extended, CCBot, Bytespider, Applebot-Extended, etc.
// Retrieval bots inherit the same content rules as SEO crawlers; training bots
// get a full Disallow. This keeps Lateron eligible for AI-answer citations
// without donating the marketing copy to training corpora.
const trainingBots = [
  "GPTBot",
  "Google-Extended",
  "CCBot",
  "Bytespider",
  "Applebot-Extended",
  "Amazonbot",
  "Meta-ExternalAgent",
  "ClaudeBot", // Anthropic's training/general crawler — retrieval uses Claude-User/Claude-SearchBot
  "anthropic-ai", // older Anthropic training UA alias — block alongside ClaudeBot
  "cohere-ai",
  "Diffbot",
  "PanguBot",
  "Timpibot",
  "ImagesiftBot",
];

export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl();
  return {
    rules: [
      // Default: all SEO crawlers and any retrieval bot not named below.
      {
        userAgent: "*",
        allow: "/",
        disallow: contentDisallow,
      },
      // Training-only crawlers: blocked entirely.
      {
        userAgent: trainingBots,
        disallow: "/",
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
