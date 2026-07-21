/**
 * lib/landing-content.ts
 *
 * Shared, presentational-agnostic copy for the landing page. Extracted here so
 * the HTML landing page (app/(routes)/_common/landing.tsx) and its Markdown twin
 * (lib/markdown.ts → /md) render from ONE source and can never drift — the same
 * single-source-of-truth pattern lib/alternatives.ts uses for the hub.
 *
 * Editorial rule (inherited): only facts safe to assert. The FAQ answers here
 * are cross-checked against LATERON_FACTS (PNG export only, one design per
 * generation, $9/$30 plans) — do not add claims the code doesn't back.
 */

/** FAQ shown on the landing page and mirrored into /md. Also powers FAQPage JSON-LD. */
export const FAQS: { q: string; a: string }[] = [
  {
    q: "What is Lateron?",
    a: "Lateron is an AI design agent. You describe your vision in plain text and it generates high-fidelity, ready-to-share UI mockups in seconds every layout, palette, and component fully realized.",
  },
  {
    q: "How does Lateron work?",
    a: "Type what you want to design. Lateron reads your prompt for layout, type scale, color, and platform conventions, then generates a high-fidelity mockup. You can refine it with follow-up prompts until it is right.",
  },
  {
    q: "What formats can I export to?",
    a: "You can download your designs as PNG.",
  },
  {
    q: "Which platforms does Lateron design for?",
    a: "You can generate mockups for mobile app screens, web pages, and dashboards, each following the layout conventions of that platform.",
  },
  {
    q: "How much does Lateron cost?",
    a: "Lateron offers two plans: Pro at $9/month with 50 generation credits, and Ultimate at $30/month with 200 generation credits. Each generation uses one credit and each edit uses half a credit.",
  },
];

/** The capability cards from the landing page, as plain title/description pairs. */
export const CAPABILITIES: { title: string; description: string }[] = [
  {
    title: "Natural language to exportable UI",
    description:
      "Type what you want. Lateron interprets layout, type scale, color theory, and platform conventions — iOS, Android, web.",
  },
  {
    title: "Refine until it's right",
    description:
      "Start from a prompt, then adjust with follow-up prompts until the design lands.",
  },
  {
    title: "Pixel-perfect mockups",
    description:
      "Every element precisely placed with industry-standard spacing and alignment.",
  },
  {
    title: "Download your designs",
    description:
      "Export any mockup as a high-resolution PNG, ready to share or drop into a deck.",
  },
  {
    title: "Platform-specific outputs",
    description:
      "Generate mockups tailored for iOS, Android, or web with correct conventions.",
  },
];
