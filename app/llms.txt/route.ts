// /llms.txt — a plain-text index for LLM-based crawlers and answer engines,
// following the llms.txt convention (a curated map of the site's key content).
//
// Honest expectations: there is no strong primary-source evidence that llms.txt
// affects citation or ranking today (Google/Bing have not committed to it). It's
// included for completeness and low cost — generated from the same data as the
// pages so it can never contradict them. If it ever becomes a real signal, the
// content is already correct.
import { getSiteUrl } from "@/lib/site";
import { ALTERNATIVES, LATERON_FACTS } from "@/lib/alternatives";

// Static text, safe to cache aggressively and prebuild.
export const dynamic = "force-static";

export function GET(): Response {
  const base = getSiteUrl();

  const lines = [
    "# Lateron",
    "",
    "> Lateron is an AI design agent: describe a screen in plain text and get a",
    "> high-fidelity interactive UI in seconds. It generates one interface per prompt,",
    "> which you can refine with follow-up prompts and download as code or PNG.",
    "",
    "## Facts",
    "",
    `- Output: ${LATERON_FACTS.output}`,
    `- Editing: ${LATERON_FACTS.editing}`,
    `- Platforms: ${LATERON_FACTS.platforms}`,
    `- Export: ${LATERON_FACTS.export}`,
    `- Pricing: ${LATERON_FACTS.pricing}`,
    `- Credits: ${LATERON_FACTS.perGeneration}`,
    "",
    "## Key pages",
    "",
    `- [Lateron](${base}/): product overview and how it works`,
    `- [Alternatives hub](${base}/alternatives): Lateron compared to ${ALTERNATIVES.length} AI UI design tools`,
    "",
    "## Markdown versions (clean text for AI crawlers)",
    "",
    `- ${base}/md: homepage as Markdown`,
    `- ${base}/md/alternatives: alternatives hub as Markdown`,
    `- ${base}/md/alternatives/{slug}: each comparison as Markdown (slugs below)`,
    "",
    "## Alternative comparisons",
    "",
    ...ALTERNATIVES.map(
      (a) => `- [${a.name} alternative](${base}/alternatives/${a.slug})`
    ),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
