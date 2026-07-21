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
import { FAQS, CAPABILITIES } from "@/lib/landing-content";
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

/** Home page as Markdown — mirrors the landing page (hero, capabilities,
 * pricing, FAQ) so AI crawlers get the full, citable content, not a stub. */
export function renderHomeMarkdown(): string {
  const base = getSiteUrl();
  const lines: string[] = [
    `# ${SITE_NAME} — AI design agent`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "## What is Lateron?",
    "",
    "Lateron is an AI design agent: you describe a screen in plain text and it",
    "returns a high-fidelity, ready-to-share UI mockup in seconds — layout,",
    "palette, and components fully realized. It generates one design per prompt,",
    "which you refine with follow-up prompts and download as a PNG.",
    "",
    factsBlock(),
    "",
    "## How it works",
    "",
    "1. Describe the screen you want in plain language.",
    "2. Lateron reads your prompt for layout, type scale, color, and platform",
    "   conventions, then generates a high-fidelity mockup.",
    "3. Refine it with follow-up prompts until it's right.",
    "4. Download the result as a high-resolution PNG.",
    "",
    "## Capabilities",
    "",
  ];

  for (const c of CAPABILITIES) {
    lines.push(`- **${c.title}.** ${c.description}`);
  }

  lines.push(
    "",
    "## Pricing",
    "",
    "- **Pro — $9/month:** 50 generation credits per month, for individual",
    "  designers and freelancers who need high-quality mockups on demand.",
    "- **Ultimate — $30/month:** 200 generation credits per month, for design",
    "  teams and agencies that need more volume.",
    "",
    "Each generation uses one credit; each edit uses half a credit.",
    "",
    "## FAQ",
    ""
  );

  for (const f of FAQS) {
    lines.push(`### ${f.q}`, "", f.a, "");
  }

  lines.push(
    "## Compare Lateron",
    "",
    `See how Lateron compares to ${ALTERNATIVES.length} design and AI tools on the [alternatives hub](${base}/alternatives).`,
    "",
    `Markdown versions: ${base}/md/alternatives`,
    "",
    `_Last updated: ${contentUpdated("/")}._`,
    ""
  );

  return lines.join("\n");
}

/** /alternatives hub as Markdown — grouped list of every competitor page. */
export function renderHubMarkdown(): string {
  const base = getSiteUrl();
  const lines: string[] = [
    `# ${SITE_NAME} alternatives`,
    "",
    `> Compare Lateron with ${ALTERNATIVES.length} AI UI design tools and find the right fit`,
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

  // Keyword-first H1 when a heroTagline is set (mirrors the HTML page), so the
  // "[competitor] alternative for [category]" phrase leads for AI crawlers too.
  const heading = alt.heroTagline
    ? `# Best ${alt.name} alternative for ${alt.heroTagline} — ${SITE_NAME}`
    : `# ${alt.name} alternative — ${SITE_NAME}`;

  const lines: string[] = [
    heading,
    "",
    `> Looking for a ${alt.name} alternative? ${SITE_NAME} is an AI design agent`,
    `> that turns a text prompt into a high-fidelity UI mockup — ${LATERON_FACTS.platforms}, downloadable as PNG.`,
    "",
  ];

  // Rich pages lead with the competitor definition (mirrors the HTML reorder):
  // it captures branded/informational intent before the alternative pitch.
  if (alt.rich) {
    lines.push(`## What is ${alt.name}?`, "", alt.theyDo, "");
  }

  lines.push(
    `## Is ${SITE_NAME} a good ${alt.name} alternative?`,
    "",
    answer,
    ""
  );

  // Compact pages keep the standalone "What {competitor} does" section; on rich
  // pages that content already leads above, so it isn't repeated here.
  if (!alt.rich) {
    lines.push(`## What ${alt.name} does`, "", alt.theyDo, "");
  }

  lines.push(
    `## Where ${SITE_NAME} differs`,
    "",
    alt.distinction,
    "",
    `## When ${alt.name} is the better choice`,
    "",
    alt.betterWithThem,
    ""
  );

  // Rich comparison content (hero pages only) — mirrors the HTML page so AI
  // crawlers get the same table, decision lists, and Q&A.
  if (alt.rich) {
    lines.push(
      // "What is {competitor}?" already leads the page above.
      `## What is ${SITE_NAME}?`,
      "",
      `${SITE_NAME} is an AI design agent: describe a screen in plain text and get a high-fidelity UI mockup — ${LATERON_FACTS.platforms} — ready to ${LATERON_FACTS.export}.`,
      "",
      `- Output: ${LATERON_FACTS.output}`,
      `- Editing: ${LATERON_FACTS.editing}`,
      `- Export: ${LATERON_FACTS.export}`,
      `- Pricing: ${LATERON_FACTS.pricing}`,
      "",
      `## Why people look for a ${alt.name} alternative`,
      "",
      ...alt.rich.whySwitch.map((s) => `- ${s}`),
      "",
      `## ${SITE_NAME} vs ${alt.name}, feature by feature`,
      "",
      `| Feature | ${SITE_NAME} | ${alt.name} |`,
      "| --- | --- | --- |",
      ...alt.rich.comparisonRows.map(
        (r) => `| ${r.feature} | ${r.lateron} | ${r.them} |`
      ),
      "",
      `## Choose ${SITE_NAME} if`,
      "",
      ...alt.rich.chooseLateronIf.map((s) => `- ${s}`),
      "",
      `## Choose ${alt.name} if`,
      "",
      ...alt.rich.chooseThemIf.map((s) => `- ${s}`),
      "",
      `## ${SITE_NAME} vs ${alt.name}, quick answers`,
      ""
    );
    for (const qa of alt.rich.quickAnswers) {
      lines.push(`### ${qa.q}`, "", qa.a, "");
    }

    // Long-tail use-case sections.
    if (alt.rich.useCases?.length) {
      for (const uc of alt.rich.useCases) {
        lines.push(`## ${uc.heading}`, "", uc.body, "");
        if (uc.bullets?.length) {
          lines.push(...uc.bullets.map((b) => `- ${b}`), "");
        }
      }
    }

    // Persona sections.
    if (alt.rich.personas?.length) {
      for (const p of alt.rich.personas) {
        lines.push(`## ${p.heading}`, "", p.body, "");
      }
    }

    // Example workflow.
    if (alt.rich.workflow) {
      lines.push(`## ${alt.rich.workflow.title}`, "");
      alt.rich.workflow.steps.forEach((step, i) =>
        lines.push(`${i + 1}. ${step}`)
      );
      lines.push("");
    }

    // Example prompts.
    if (alt.rich.examplePrompts?.length) {
      lines.push(`## Example prompts to try in ${SITE_NAME}`, "");
      for (const ep of alt.rich.examplePrompts) {
        lines.push(`- **${ep.title}:** ${ep.prompt}`);
      }
      lines.push("");
    }

    // Honest "when not us".
    if (alt.rich.whenNotUs?.length) {
      lines.push(
        `## When ${SITE_NAME} is not the right ${alt.name} alternative`,
        "",
        ...alt.rich.whenNotUs.map((s) => `- ${s}`),
        ""
      );
    }

    // Second Q&A block.
    if (alt.rich.extraFaqs?.length) {
      lines.push(`## More questions about ${SITE_NAME}`, "");
      for (const f of alt.rich.extraFaqs) {
        lines.push(`### ${f.q}`, "", f.a, "");
      }
    }
  }

  lines.push(
    factsBlock(),
    "",
    `Full comparison (HTML): ${base}/alternatives/${alt.slug}`,
    `All alternatives: ${base}/alternatives`,
    "",
    `_Last updated: ${contentUpdated(`/alternatives/${alt.slug}`)}._`,
    ""
  );

  return lines.join("\n");
}
