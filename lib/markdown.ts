/**
 * lib/markdown.ts
 *
 * Clean-Markdown renderings of the public pages, generated from the SAME data
 * as the HTML (lib/alternatives.ts, lib/site.ts) so the two can never drift.
 *
 * Why serve Markdown at all (GEO):
 * AI crawlers and answer engines don't execute JavaScript and prefer to ingest
 * plain, low-noise text. A dedicated `.md`-style representation of each page —
 * headings, self-contained answer blocks, comparison tables — is the most
 * reliably *citable* form of the same content: no nav chrome, no styling, no
 * markup to parse. These renderers back the /md/* route handlers and are linked
 * from each HTML page via <link rel="alternate" type="text/markdown">.
 *
 * Editorial rule is inherited from lib/alternatives.ts: only facts that are safe
 * to assert (LATERON_FACTS) — never invented pricing or features.
 */
import {
  ALTERNATIVES,
  ALTERNATIVE_BY_SLUG,
  LATERON_FACTS,
  type Alternative,
  type AlternativeCategory,
} from "@/lib/alternatives";
import { getSiteUrl, SITE_NAME, SITE_DESCRIPTION, contentUpdated } from "@/lib/site";

// Same category order the HTML hub renders in, so the Markdown mirror matches.
const CATEGORY_ORDER: AlternativeCategory[] = [
  "AI image generator",
  "Graphic design platform",
  "Professional design tool",
  "Website builder",
  "Logo & brand maker",
  "AI UI / deck generator",
];

/** A short, human-readable "Facts" block reused across every Markdown page. */
function factsBlock(): string {
  return [
    "## Key facts",
    "",
    `- **Output:** ${LATERON_FACTS.output}`,
    `- **Editing:** ${LATERON_FACTS.editing}`,
    `- **Platforms:** ${LATERON_FACTS.platforms}`,
    `- **Export:** ${LATERON_FACTS.export}`,
    `- **Pricing:** ${LATERON_FACTS.pricing}`,
    `- **Credits:** ${LATERON_FACTS.perGeneration}`,
  ].join("\n");
}

/** Home page as Markdown — product overview + facts + link to comparisons. */
export function renderHomeMarkdown(): string {
  const base = getSiteUrl();
  return [
    `# ${SITE_NAME} — AI design agent`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "## What is Lateron?",
    "",
    "Lateron is an AI design agent: you describe a screen in plain text and it",
    "returns a high-fidelity UI mockup in seconds. It generates one design per",
    "prompt, which you refine with follow-up prompts and download as a PNG.",
    "",
    factsBlock(),
    "",
    "## Compare Lateron",
    "",
    `See how Lateron compares to 24 design and AI tools on the [alternatives hub](${base}/alternatives).`,
    "",
    `_Last updated: ${contentUpdated("/")}._`,
    "",
  ].join("\n");
}

/** /alternatives hub as Markdown — grouped list of every competitor page. */
export function renderHubMarkdown(): string {
  const base = getSiteUrl();
  const lines: string[] = [
    `# ${SITE_NAME} alternatives`,
    "",
    "> Compare Lateron with 24 popular design and AI tools and find the right fit",
    "> for turning prompts into high-fidelity UI mockups.",
    "",
    factsBlock(),
    "",
  ];

  for (const category of CATEGORY_ORDER) {
    const group = ALTERNATIVES.filter((a) => a.category === category);
    if (group.length === 0) continue;
    lines.push(`## ${category}`, "");
    for (const a of group) {
      lines.push(
        `- [${a.name} alternative](${base}/alternatives/${a.slug}) — ${a.distinction}`
      );
    }
    lines.push("");
  }

  lines.push(`_Last updated: ${contentUpdated("/alternatives")}._`, "");
  return lines.join("\n");
}

/**
 * One competitor page as Markdown. Front-loads the self-contained `citableAnswer`
 * (the passage AI engines are most likely to extract) exactly as the HTML page
 * does. Returns null for an unknown slug so the route can 404.
 */
export function renderAlternativeMarkdown(slug: string): string | null {
  const alt: Alternative | undefined = ALTERNATIVE_BY_SLUG[slug];
  if (!alt) return null;

  const base = getSiteUrl();
  const answer = alt.citableAnswer ?? alt.distinction;

  return [
    `# ${alt.name} alternative — ${SITE_NAME}`,
    "",
    `> Looking for a ${alt.name} alternative? ${SITE_NAME} is an AI design agent`,
    `> that turns a text prompt into a high-fidelity UI mockup — ${LATERON_FACTS.platforms}, downloadable as PNG.`,
    "",
    `## Is ${SITE_NAME} a good ${alt.name} alternative?`,
    "",
    answer,
    "",
    `## What ${alt.name} does`,
    "",
    alt.theyDo,
    "",
    `## Where ${SITE_NAME} differs`,
    "",
    alt.distinction,
    "",
    `## When ${alt.name} is the better choice`,
    "",
    alt.betterWithThem,
    "",
    factsBlock(),
    "",
    `Full comparison (HTML): ${base}/alternatives/${alt.slug}`,
    `All alternatives: ${base}/alternatives`,
    "",
    `_Last updated: ${contentUpdated(`/alternatives/${alt.slug}`)}._`,
    "",
  ].join("\n");
}
