// Server Component: the /alternatives SEO/GEO hub. Purely presentational and
// rendered on the server so crawlers and AI answer engines see the full grid and
// JSON-LD in the initial HTML. Links out to one dedicated page per competitor
// (/alternatives/[slug]) — the pattern that ranks for "[tool] alternative".
import type { Metadata } from "next";
import Link from "next/link";
import { SignUpButton } from "@clerk/nextjs";
import Header from "../_common/header";
import Reveal from "../_common/reveal";
import { ALTERNATIVES, type AlternativeCategory } from "@/lib/alternatives";
import { getSiteUrl, SITE_NAME, contentUpdated } from "@/lib/site";

export const metadata: Metadata = {
  title: "Lateron Alternatives — AI Design Tools Compared",
  description:
    "Compare Lateron with AI UI design tools like Uizard, UX Pilot, and Banani. See where an AI design agent that turns prompts into high-fidelity UI mockups fits best.",
  alternates: {
    canonical: "/alternatives",
    // Markdown twin for AI crawlers (see app/md/alternatives/route.ts).
    types: { "text/markdown": "/md/alternatives" },
  },
  openGraph: {
    title: "Lateron Alternatives — AI Design Tools Compared",
    description:
      "Compare Lateron with AI UI design tools like Uizard, UX Pilot, and Banani and find the right fit for turning prompts into high-fidelity UI mockups.",
    url: `${getSiteUrl()}/alternatives`,
    type: "website",
  },
};

// Render order for the category groups on the hub.
const CATEGORY_ORDER: AlternativeCategory[] = [
  "AI image generator",
  "Graphic design platform",
  "Professional design tool",
  "Website builder",
  "Logo & brand maker",
  "AI UI / deck generator",
];

export default function AlternativesHub() {
  const base = getSiteUrl();

  const updated = contentUpdated("/alternatives");

  // ItemList + WebPage JSON-LD: gives search + answer engines the full set of
  // comparison pages as one navigable collection, plus an honest content date.
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${base}/alternatives`,
        url: `${base}/alternatives`,
        name: `${SITE_NAME} alternatives`,
        dateModified: updated,
        datePublished: updated,
        isPartOf: { "@type": "WebSite", name: SITE_NAME, url: base },
      },
      {
        "@type": "ItemList",
        name: `${SITE_NAME} alternatives`,
        itemListElement: ALTERNATIVES.map((a, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: `${a.name} alternative`,
          url: `${base}/alternatives/${a.slug}`,
        })),
      },
    ],
  };

  const byCategory = CATEGORY_ORDER.map((category) => ({
    category,
    items: ALTERNATIVES.filter((a) => a.category === category),
  })).filter((group) => group.items.length > 0);

  return (
    <div className="min-h-screen bg-[#020202] text-[#FAFAFA] font-sans antialiased overflow-x-hidden relative">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Header isAuthenticated={false} />

      {/* Hero */}
      <section className="relative z-[2] px-5 sm:px-8 md:px-12 pt-14 sm:pt-20 pb-12 max-w-[1480px] mx-auto">
        <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#FFB800] mb-4 flex items-center gap-2 before:content-['→'] before:text-[#FFB800]">
          // alternatives
        </div>
        <h1 className="font-sans font-semibold text-[clamp(40px,5.5vw,76px)] leading-[0.98] tracking-[-0.04em] text-[#FAFAFA] mb-6 max-w-[900px]">
          Lateron vs the tools<br />
          you already{" "}
          <span className="font-['Fraunces'] italic font-light text-[#FFB800]">
            know.
          </span>
        </h1>
        <p className="text-base leading-[1.55] text-[#A8A8A8] max-w-[620px] mb-9">
          Most design tools give you a blank canvas or a single image. Lateron is
          an AI design agent: describe a screen and get a high-fidelity interactive
          UI built to mobile, web, or dashboard conventions — downloadable as code
          or PNG. Here&apos;s an honest look at how it compares to AI UI design tools like
          Uizard, UX Pilot, and Banani, and when each one is the better choice.
        </p>
        <SignUpButton>
          <button

            data-umami-event="alternatives-signup-click"
            className="font-sans text-[13px] font-semibold px-5 py-[11px] rounded-full border-none cursor-pointer transition-all hover:-translate-y-0.5 bg-[#FFB800] text-[#0A0A0A] inline-flex items-center gap-1.5"
          >
            Try Lateron
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
          </button>
        </SignUpButton>
      </section>

      {/* Comparison grid, grouped by category */}
      <section className="relative z-[2] px-5 sm:px-8 md:px-12 py-8 pb-20 max-w-[1480px] mx-auto">
        {byCategory.map((group, gi) => (
          <div key={group.category} className={gi > 0 ? "mt-16" : ""}>
            <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-6">
              {group.category}
            </h2>
            <Reveal delay={60} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[18px]">
              {group.items.map((a) => (
                <Link
                  key={a.slug}
                  href={`/alternatives/${a.slug}`}
                  prefetch={false}
                  className="group bg-[#000000] border border-[#2A2A2A] rounded-3xl p-7 transition-all hover:border-[#3A3A3A] hover:-translate-y-0.5 no-underline"
                >
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-sans font-medium text-xl tracking-[-0.02em] text-[#FAFAFA]">
                      {a.name} alternative
                    </h3>
                    <span className="text-[#5C5C5C] transition-colors group-hover:text-[#FFB800]">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                    </span>
                  </div>
                  <p className="text-sm text-[#A8A8A8] leading-[1.55]">
                    {a.distinction}
                  </p>
                </Link>
              ))}
            </Reveal>
          </div>
        ))}
      </section>
    </div>
  );
}
