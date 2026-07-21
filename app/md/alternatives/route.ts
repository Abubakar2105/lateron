// /md/alternatives — the comparison hub as clean Markdown for AI crawlers.
import { renderHubMarkdown } from "@/lib/markdown";

export const dynamic = "force-static";

export function GET(): Response {
  return new Response(renderHubMarkdown(), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
