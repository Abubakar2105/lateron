// /md — the homepage rendered as clean Markdown for AI crawlers / answer engines.
// Content comes from lib/markdown.ts (same data as the HTML), so it can't drift.
import { renderHomeMarkdown } from "@/lib/markdown";

// Pure function of build-time data — safe to prebuild and cache hard.
export const dynamic = "force-static";

export function GET(): Response {
  return new Response(renderHomeMarkdown(), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
