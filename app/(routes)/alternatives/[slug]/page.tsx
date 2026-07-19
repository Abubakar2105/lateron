// Server Component: one dedicated comparison page per competitor, at
// /alternatives/[slug]. This is the page that actually ranks for
// "[competitor] alternative" — one URL, one target query, full content and
// JSON-LD in the server-rendered HTML for both crawlers and AI answer engines.
//
// All 24 pages are statically generated at build time (generateStaticParams),
// and dynamicParams is disabled so an unknown slug 404s rather than rendering a
// thin/empty page that could dilute crawl budget.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { RegisterLink } from "@kinde-oss/kinde-auth-nextjs/components";
import Header from "../../_common/header";
import Reveal from "../../_common/reveal";
import {
  ALTERNATIVES,
  ALTERNATIVE_BY_SLUG,
  LATERON_FACTS,
} from "@/lib/alternatives";
import { getSiteUrl, SITE_NAME, contentUpdated } from "@/lib/site";

// Prebuild every competitor page at build time.
export function generateStaticParams() {
  return ALTERNATIVES.map((a) => ({ slug: a.slug }));
}

// A slug outside the known set is a real 404, not a rendered blank.
export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const alt = ALTERNATIVE_BY_SLUG[slug];
  if (!alt) return {};

  const title = `${alt.name} Alternative — ${SITE_NAME}`;
  const description = `Looking for a ${alt.name} alternative? ${SITE_NAME} is an AI design agent that turns a text prompt into a high-fidelity UI mockup — ${LATERON_FACTS.platforms}, downloadable as PNG.`;

  return {
    title,
    description,
    alternates: { canonical: `/alternatives/${alt.slug}` },
    openGraph: {
      title,
      description,
      url: `${getSiteUrl()}/alternatives/${alt.slug}`,
      type: "article",
    },
  };
}

export default async function AlternativePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const alt = ALTERNATIVE_BY_SLUG[slug];
  if (!alt) notFound();

  const base = getSiteUrl();
  const url = `${base}/alternatives/${alt.slug}`;
  // Real content date (lib/site.ts), not build time. Used for the visible
  // "last updated" stamp and the WebPage JSON-LD dates — a freshness signal AI
  // answer engines weight, but only honest when it reflects real edits.
  const updated = contentUpdated(`/alternatives/${alt.slug}`);
  const updatedLabel = new Date(updated).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Related pages: same category first, then fill from the rest — gives every
  // page internal links to its siblings (crawl depth + topical clustering).
  const related = [
    ...ALTERNATIVES.filter(
      (a) => a.category === alt.category && a.slug !== alt.slug
    ),
    ...ALTERNATIVES.filter((a) => a.category !== alt.category),
  ].slice(0, 6);

  // JSON-LD: FAQPage mirrors the visible Q&A below (Google requires parity),
  // plus a BreadcrumbList so the hub → page hierarchy is machine-readable.
  //
  // These are product-level questions on purpose. The competitor-comparison
  // answer lives once, in the front-loaded citableAnswer section, and
  // "where Lateron differs" / "when {competitor} is better" each render once in
  // their own cards — so the FAQ deliberately does NOT restate distinction or
  // betterWithThem (that double-render was the on-page duplication the content
  // audit flagged). Cost/output/editing are the real buyer questions and appear
  // nowhere else as prose.
  const faqs = [
    {
      q: `How much does ${SITE_NAME} cost?`,
      a: `${SITE_NAME} has two plans: Pro at $9/month for 50 generations and Ultimate at $30/month for 200. Each generation uses one credit and each edit costs half a credit.`,
    },
    {
      q: `What do you get from each generation?`,
      a: `One high-fidelity design per prompt, covering mobile app, web, and dashboard layouts. You can download the result as a PNG.`,
    },
    {
      q: `Can you change a ${SITE_NAME} design after generating it?`,
      a: `Yes. You refine any design by sending a follow-up prompt, and an edit costs half a credit rather than a full one.`,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: `${alt.name} Alternative — ${SITE_NAME}`,
        dateModified: updated,
        datePublished: updated,
        isPartOf: { "@type": "WebSite", name: SITE_NAME, url: base },
        // Attribute the page to the organization that publishes it — no fake
        // person byline. Gives answer engines an entity to credit on a
        // competitive "[tool] alternative" query.
        author: { "@type": "Organization", name: `${SITE_NAME}`, url: base },
        publisher: { "@type": "Organization", name: `${SITE_NAME}`, url: base },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Alternatives",
            item: `${base}/alternatives`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: `${alt.name} alternative`,
            item: `${base}/alternatives/${alt.slug}`,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#020202] text-[#FAFAFA] font-sans antialiased overflow-x-hidden relative">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Header isAuthenticated={false} />

      {/* Hero */}
      <section className="relative z-[2] px-5 sm:px-8 md:px-12 pt-14 sm:pt-20 pb-12 max-w-[1000px] mx-auto">
        {/* Breadcrumb */}
        <nav className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#5C5C5C] mb-8 flex items-center gap-2">
          <Link href="/alternatives" className="hover:text-[#FAFAFA] transition-colors">
            Alternatives
          </Link>
          <span className="text-[#FFB800]">/</span>
          <span className="text-[#A8A8A8]">{alt.name}</span>
        </nav>

        <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#FFB800] mb-5 flex items-center gap-3 flex-wrap">
          <span>[ {alt.category} ]</span>
          <span className="text-[#5C5C5C] normal-case tracking-normal">
            By the {SITE_NAME} team
          </span>
          <time dateTime={updated} className="text-[#5C5C5C] normal-case tracking-normal">
            Updated {updatedLabel}
          </time>
        </div>

        <h1 className="font-sans font-semibold text-[clamp(36px,5vw,68px)] leading-[1.02] tracking-[-0.03em] text-[#FAFAFA] mb-6">
          The {SITE_NAME} alternative to{" "}
          <span className="font-['Fraunces'] italic font-light text-[#FFB800]">
            {alt.name}
          </span>
          .
        </h1>

        <p className="text-base sm:text-lg leading-[1.6] text-[#A8A8A8] max-w-[680px] mb-9">
          {SITE_NAME} is an AI design agent: describe a screen in plain text and
          get {LATERON_FACTS.output}, covering {LATERON_FACTS.platforms}, ready to{" "}
          {LATERON_FACTS.export}.
        </p>

        <RegisterLink>
          <button
            data-umami-event={`alternatives-cta-${alt.slug}`}
            className="font-sans text-[13px] font-semibold px-5 py-3 rounded-full border-none cursor-pointer transition-all hover:-translate-y-0.5 bg-[#FFB800] text-[#0A0A0A] inline-flex items-center gap-1.5"
          >
            Try {SITE_NAME}
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
          </button>
        </RegisterLink>
      </section>

      {/* Front-loaded citable answer — the self-contained passage AI-search
          engines extract, and the unique long-form copy per page. Only renders
          when authored (falls back to nothing while entries are filled in). */}
      {alt.citableAnswer && (
        <section className="relative z-[2] px-5 sm:px-8 md:px-12 pb-4 max-w-[1000px] mx-auto">
          <Reveal>
            <h2 className="font-sans font-medium text-[clamp(22px,3vw,32px)] leading-snug tracking-[-0.02em] text-[#FAFAFA] mb-5">
              Is {SITE_NAME} a good {alt.name} alternative?
            </h2>
            <p className="text-base leading-[1.7] text-[#C4C4C4] max-w-[760px]">
              {alt.citableAnswer}
            </p>
          </Reveal>
        </section>
      )}

      {/* Proof of use (E-E-A-T Experience signal): real screens generated by
          Lateron, shown so the page demonstrates the product rather than only
          describing it. a.webp / b.webp are genuine Lateron outputs (same
          assets the landing page showcases). Lazy-loaded, explicit dimensions
          to avoid layout shift. */}
      <section className="relative z-[2] px-5 sm:px-8 md:px-12 pb-8 max-w-[1000px] mx-auto">
        <Reveal>
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-5">
            // real screens generated by {SITE_NAME}
          </div>
          <figure className="m-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[18px]">
              <Image
                src="/a.webp"
                alt={`A mobile app screen generated by ${SITE_NAME} from a text prompt`}
                width={1721}
                height={914}
                sizes="(max-width: 640px) 100vw, 480px"
                className="w-full h-auto rounded-2xl border border-[#2A2A2A]"
              />
              <Image
                src="/b.webp"
                alt={`A web dashboard generated by ${SITE_NAME} from a text prompt`}
                width={1199}
                height={1312}
                sizes="(max-width: 640px) 100vw, 480px"
                className="w-full h-auto rounded-2xl border border-[#2A2A2A]"
              />
            </div>
            <figcaption className="mt-4 text-[13px] text-[#5C5C5C] leading-[1.6]">
              Actual output from {SITE_NAME} — each screen was produced from a
              single text prompt, then downloadable as PNG.
            </figcaption>
          </figure>
        </Reveal>
      </section>

      {/* Comparison body */}
      <section className="relative z-[2] px-5 sm:px-8 md:px-12 pb-16 max-w-[1000px] mx-auto">
        <Reveal className="grid grid-cols-1 md:grid-cols-2 gap-[18px]">
          {/* What they do */}
          <div className="bg-[#000000] border border-[#2A2A2A] rounded-3xl p-8">
            <div className="font-mono text-[11px] text-[#5C5C5C] mb-4">
              // what {alt.name} is known for
            </div>
            <p className="text-sm text-[#A8A8A8] leading-[1.6]">{alt.theyDo}</p>
          </div>

          {/* Where Lateron differs */}
          <div className="bg-[#000000] border border-[#FFB800] rounded-3xl p-8">
            <div className="font-mono text-[11px] text-[#FFB800] mb-4">
              // where {SITE_NAME} is different
            </div>
            <p className="text-sm text-[#FAFAFA] leading-[1.6]">
              {alt.distinction}
            </p>
          </div>
        </Reveal>

        {/* At-a-glance facts */}
        <Reveal delay={60} className="mt-[18px] bg-[#000000] border border-[#2A2A2A] rounded-3xl p-8">
          <div className="font-mono text-[11px] text-[#5C5C5C] mb-6">
            // {SITE_NAME} at a glance
          </div>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-5">
            {[
              { k: "Output", v: LATERON_FACTS.output },
              { k: "Platforms", v: LATERON_FACTS.platforms },
              { k: "Export", v: LATERON_FACTS.export },
              { k: "Pricing", v: LATERON_FACTS.pricing },
            ].map((row) => (
              <div key={row.k} className="flex flex-col gap-1">
                <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C5C5C]">
                  {row.k}
                </dt>
                <dd className="text-sm text-[#FAFAFA]">{row.v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>

        {/* Fairness: when the competitor is the better pick */}
        <Reveal delay={120} className="mt-[18px] bg-[#000000] border border-[#2A2A2A] rounded-3xl p-8">
          <div className="font-mono text-[11px] text-[#5C5C5C] mb-4">
            // when {alt.name} is the better choice
          </div>
          <p className="text-sm text-[#A8A8A8] leading-[1.6]">
            {alt.betterWithThem}
          </p>
        </Reveal>

        {/* FAQ — mirrors the FAQPage JSON-LD above */}
        <div className="mt-14">
          <h2 className="font-sans font-medium text-[clamp(26px,3.5vw,40px)] leading-tight tracking-[-0.02em] mb-8">
            Common questions about {SITE_NAME}.
          </h2>
          <div className="grid grid-cols-1 gap-[18px]">
            {faqs.map((f, i) => (
              <div
                key={i}
                className="bg-[#000000] border border-[#2A2A2A] rounded-3xl p-7"
              >
                <h3 className="font-sans font-medium text-lg leading-snug tracking-[-0.01em] mb-3 text-[#FAFAFA]">
                  {f.q}
                </h3>
                <p className="text-sm text-[#A8A8A8] leading-[1.6]">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Related alternatives — internal linking */}
      <section className="relative z-[2] px-5 sm:px-8 md:px-12 pb-20 max-w-[1000px] mx-auto">
        <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#FFB800] mb-6 flex items-center gap-2 before:content-['→'] before:text-[#FFB800]">
          // compare more alternatives
        </div>
        <div className="flex flex-wrap gap-2.5">
          {related.map((r) => (
            <Link
              key={r.slug}
              href={`/alternatives/${r.slug}`}
              className="px-4 py-2 rounded-full border border-[#2A2A2A] bg-[#000000] text-[#A8A8A8] text-[13px] transition-colors hover:border-[#3A3A3A] hover:text-[#FAFAFA]"
            >
              {r.name} alternative
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
