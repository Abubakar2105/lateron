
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

  // Per-entry overrides (rich hero pages) beat the generic template: a
  // competitor-aware title/description earns the click on high-intent
  // "[tool] alternative" SERPs. Falls back to the template when unset.
  const title = alt.metaTitle ?? `${alt.name} Alternative — ${SITE_NAME}`;
  const description =
    alt.metaDescription ??
    `Looking for a ${alt.name} alternative? ${SITE_NAME} is an AI design agent that turns a text prompt into a high-fidelity UI mockup — ${LATERON_FACTS.platforms}, downloadable as PNG.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/alternatives/${alt.slug}`,
      // Markdown twin for AI crawlers (see app/md/alternatives/[slug]/route.ts).
      types: { "text/markdown": `/md/alternatives/${alt.slug}` },
    },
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

  // Comparison-focused Q&A (rich pages only). Kept separate from the product FAQ
  // so questions never duplicate, then merged into the FAQPage JSON-LD below so
  // both blocks are eligible for rich results / AI extraction.
  const quickAnswers = alt.rich?.quickAnswers ?? [];
  const extraFaqs = alt.rich?.extraFaqs ?? [];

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
        // Model the competitor as its own entity so answer/search engines see
        // BOTH tools this page compares — a citation edge on "[tool] alternative"
        // queries. Only widely-known homepage URL + name; no invented facts.
        // Rendered only when the entry supplies competitorUrl (rich hero pages).
        ...(alt.competitorUrl
          ? {
              mentions: {
                "@type": "SoftwareApplication",
                name: alt.name,
                ...(alt.competitorAlternateName
                  ? { alternateName: alt.competitorAlternateName }
                  : {}),
                applicationCategory: "DesignApplication",
                operatingSystem: "Web",
                url: alt.competitorUrl,
              },
            }
          : {}),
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
        mainEntity: [...faqs, ...quickAnswers, ...extraFaqs].map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      // SoftwareApplication: gives answer/search engines an entity to attach to
      // Lateron on a competitive "[tool] alternative" query. Only on rich pages
      // to keep the compact template lean. Facts come from LATERON_FACTS.
      ...(alt.rich
        ? [
            {
              "@type": "SoftwareApplication",
              name: SITE_NAME,
              applicationCategory: "DesignApplication",
              operatingSystem: "Web",
              url: base,
              description: `${SITE_NAME} is an AI design agent that turns a text prompt into a high-fidelity UI mockup — ${LATERON_FACTS.platforms}, ${LATERON_FACTS.export}.`,
              offers: [
                {
                  "@type": "Offer",
                  name: "Pro",
                  price: "9",
                  priceCurrency: "USD",
                },
                {
                  "@type": "Offer",
                  name: "Ultimate",
                  price: "30",
                  priceCurrency: "USD",
                },
              ],
            },
          ]
        : []),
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

        {/* Keyword-first H1 when heroTagline is set (front-loads the
            "[competitor] alternative" phrase for branded + informational
            intent); brand-first default otherwise. */}
        {alt.heroTagline ? (
          <h1 className="font-sans font-semibold text-[clamp(36px,5vw,68px)] leading-[1.02] tracking-[-0.03em] text-[#FAFAFA] mb-6">
            Best{" "}
            <span className="font-['Fraunces'] italic font-light text-[#FFB800]">
              {alt.name}
            </span>{" "}
            alternative for {alt.heroTagline}.
          </h1>
        ) : (
          <h1 className="font-sans font-semibold text-[clamp(36px,5vw,68px)] leading-[1.02] tracking-[-0.03em] text-[#FAFAFA] mb-6">
            The {SITE_NAME} alternative to{" "}
            <span className="font-['Fraunces'] italic font-light text-[#FFB800]">
              {alt.name}
            </span>
            .
          </h1>
        )}

        <p className="text-base sm:text-lg leading-[1.6] text-[#A8A8A8] max-w-[680px] mb-9">
          {alt.heroTagline ? (
            <>
              {SITE_NAME} is a {alt.name} alternative for founders and builders
              who want to describe a screen in plain text and get{" "}
              {LATERON_FACTS.output}, covering {LATERON_FACTS.platforms}, ready
              to {LATERON_FACTS.export}.
            </>
          ) : (
            <>
              {SITE_NAME} is an AI design agent: describe a screen in plain text
              and get {LATERON_FACTS.output}, covering {LATERON_FACTS.platforms},
              ready to {LATERON_FACTS.export}.
            </>
          )}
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

      {/* Lead with "What is {competitor}?" on rich pages — a tight, factual
          definition of the competitor entity placed above the pitch. This is
          what captures branded + informational intent ("what is {competitor}",
          "{competitor} review") and what AI answer engines lift for the
          definitional query, before the page pivots to the alternative angle. */}
      {alt.rich && (
        <section className="relative z-[2] px-5 sm:px-8 md:px-12 pt-2 pb-6 max-w-[1000px] mx-auto">
          <Reveal>
            <h2 className="font-sans font-medium text-[clamp(26px,3.5vw,40px)] leading-tight tracking-[-0.02em] text-[#FAFAFA] mb-4">
              What is {alt.name}?
            </h2>
            <p className="text-base leading-[1.7] text-[#C4C4C4] max-w-[760px]">
              {alt.theyDo}
            </p>
          </Reveal>
        </section>
      )}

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

        {/* ── Rich comparison layout (hero pages only) ───────────────────────
            Renders only when alt.rich is authored. Modeled on top-ranking
            "[tool] alternative" pages: a feature table, why-switch bullets,
            two decision lists, and a comparison Q&A block — all populated with
            Lateron's verified facts, never features it lacks. */}
        {alt.rich && (
          <>
            {/* What is Lateron? — entity-definition H2 for AI extraction.
                ("What is {competitor}?" now leads the page, right under the
                hero, so branded/informational searchers get the definition
                first — see the section above the citable answer.) */}
            <Reveal delay={135} className="mt-4">
              <h2 className="font-sans font-medium text-[clamp(26px,3.5vw,40px)] leading-tight tracking-[-0.02em] mb-4">
                What is {SITE_NAME}?
              </h2>
              <p className="text-base leading-[1.7] text-[#C4C4C4] max-w-[760px] mb-5">
                {SITE_NAME} is an AI design agent: describe a screen in plain text
                and get a high-fidelity UI mockup — {LATERON_FACTS.platforms} —
                ready to {LATERON_FACTS.export}.
              </p>
              <ul className="flex flex-col gap-2 list-none max-w-[680px]">
                {[
                  `Output: ${LATERON_FACTS.output}`,
                  `Editing: ${LATERON_FACTS.editing}`,
                  `Export: ${LATERON_FACTS.export}`,
                  `Pricing: ${LATERON_FACTS.pricing}`,
                ].map((fact) => (
                  <li key={fact} className="flex items-start gap-3 text-sm text-[#A8A8A8] leading-[1.6]">
                    <span className="text-[#FFB800] mt-0.5 shrink-0">→</span>
                    {fact}
                  </li>
                ))}
              </ul>
            </Reveal>

            {/* Feature-by-feature comparison table */}
            <Reveal delay={140} className="mt-14">
              <h2 className="font-sans font-medium text-[clamp(26px,3.5vw,40px)] leading-tight tracking-[-0.02em] mb-3">
                {SITE_NAME} vs {alt.name}, feature by feature.
              </h2>
              <p className="text-sm text-[#A8A8A8] leading-[1.6] max-w-[680px] mb-8">
                An honest, side-by-side look for teams choosing between the two.
                Competitor details are kept at a widely-known level; verify
                current specifics on {alt.name}&apos;s own site.
              </p>
              <div className="overflow-x-auto rounded-3xl border border-[#2A2A2A]">
                <table className="w-full border-collapse text-left min-w-[560px]">
                  <thead>
                    <tr className="bg-[#000000]">
                      <th className="p-5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C5C5C] font-medium">
                        Feature
                      </th>
                      <th className="p-5 font-sans text-sm text-[#FFB800] font-semibold border-l border-[#2A2A2A]">
                        {SITE_NAME}
                      </th>
                      <th className="p-5 font-sans text-sm text-[#FAFAFA] font-semibold border-l border-[#2A2A2A]">
                        {alt.name}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {alt.rich.comparisonRows.map((row, i) => (
                      <tr
                        key={row.feature}
                        className={i % 2 === 0 ? "bg-[#050505]" : "bg-[#000000]"}
                      >
                        <th
                          scope="row"
                          className="p-5 font-sans text-[13px] font-medium text-[#A8A8A8] align-top border-t border-[#2A2A2A]"
                        >
                          {row.feature}
                        </th>
                        <td className="p-5 text-[13px] text-[#FAFAFA] align-top border-t border-l border-[#2A2A2A] leading-[1.5]">
                          {row.lateron}
                        </td>
                        <td className="p-5 text-[13px] text-[#A8A8A8] align-top border-t border-l border-[#2A2A2A] leading-[1.5]">
                          {row.them}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Reveal>

            {/* Why people look for an alternative */}
            <Reveal delay={60} className="mt-14 bg-[#000000] border border-[#2A2A2A] rounded-3xl p-8">
              <h2 className="font-sans font-medium text-[clamp(20px,3vw,28px)] leading-snug tracking-[-0.02em] mb-6">
                Why people look for a {alt.name} alternative
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3.5 list-none">
                {alt.rich.whySwitch.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="text-[#FFB800] mt-0.5 shrink-0">→</span>
                    <span className="text-sm text-[#A8A8A8] leading-[1.5]">{item}</span>
                  </li>
                ))}
              </ul>
            </Reveal>

            {/* Two decision lists: choose Lateron / choose them */}
            <Reveal delay={80} className="mt-[18px] grid grid-cols-1 md:grid-cols-2 gap-[18px]">
              <div className="bg-[#000000] border border-[#FFB800] rounded-3xl p-8">
                <h3 className="font-sans font-medium text-lg tracking-[-0.01em] mb-5 text-[#FAFAFA]">
                  Choose {SITE_NAME} if
                </h3>
                <ul className="flex flex-col gap-3 list-none">
                  {alt.rich.chooseLateronIf.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <svg className="w-4 h-4 text-[#FFB800] mt-0.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
                      <span className="text-sm text-[#A8A8A8] leading-[1.5]">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-[#000000] border border-[#2A2A2A] rounded-3xl p-8">
                <h3 className="font-sans font-medium text-lg tracking-[-0.01em] mb-5 text-[#FAFAFA]">
                  Choose {alt.name} if
                </h3>
                <ul className="flex flex-col gap-3 list-none">
                  {alt.rich.chooseThemIf.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <svg className="w-4 h-4 text-[#5C5C5C] mt-0.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
                      <span className="text-sm text-[#A8A8A8] leading-[1.5]">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            {/* Comparison Q&A (distinct from the product FAQ; both in JSON-LD) */}
            <div className="mt-14">
              <h2 className="font-sans font-medium text-[clamp(26px,3.5vw,40px)] leading-tight tracking-[-0.02em] mb-8">
                {SITE_NAME} vs {alt.name}, quick answers.
              </h2>
              <div className="grid grid-cols-1 gap-[18px]">
                {quickAnswers.map((f, i) => (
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
          </>
        )}

        {/* ── Long-tail use-case sections (rich pages) ────────────────────────
            Each heading targets a "[competitor] alternative for [use case]"
            query. All content maps to real Lateron capabilities. */}
        {alt.rich?.useCases && alt.rich.useCases.length > 0 && (
          <div className="mt-16">
            <h2 className="font-sans font-medium text-[clamp(26px,3.5vw,40px)] leading-tight tracking-[-0.02em] mb-3">
              {SITE_NAME} as a {alt.name} alternative, by use case.
            </h2>
            <p className="text-sm text-[#A8A8A8] leading-[1.6] max-w-[680px] mb-10">
              Where {SITE_NAME} fits best depends on what you&apos;re trying to
              make. Here&apos;s an honest look at the jobs it does well.
            </p>
            <div className="flex flex-col gap-10">
              {alt.rich.useCases.map((uc) => (
                <div key={uc.heading}>
                  <h3 className="font-sans font-medium text-xl sm:text-2xl leading-snug tracking-[-0.02em] mb-3 text-[#FAFAFA]">
                    {uc.heading}
                  </h3>
                  <p className="text-sm sm:text-base text-[#A8A8A8] leading-[1.7] max-w-[760px]">
                    {uc.body}
                  </p>
                  {uc.bullets && (
                    <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 list-none max-w-[760px]">
                      {uc.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-3">
                          <span className="text-[#FFB800] mt-0.5 shrink-0">→</span>
                          <span className="text-sm text-[#A8A8A8] leading-[1.5]">{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Persona sections — "[competitor] alternative for [audience]" */}
        {alt.rich?.personas && alt.rich.personas.length > 0 && (
          <div className="mt-16">
            <h2 className="font-sans font-medium text-[clamp(26px,3.5vw,40px)] leading-tight tracking-[-0.02em] mb-10">
              {SITE_NAME} as a {alt.name} alternative, by who&apos;s using it.
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px]">
              {alt.rich.personas.map((p) => (
                <div
                  key={p.heading}
                  className="bg-[#000000] border border-[#2A2A2A] rounded-3xl p-7"
                >
                  <h3 className="font-sans font-medium text-lg leading-snug tracking-[-0.01em] mb-3 text-[#FAFAFA]">
                    {p.heading}
                  </h3>
                  <p className="text-sm text-[#A8A8A8] leading-[1.65]">{p.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Example workflow */}
        {alt.rich?.workflow && (
          <div className="mt-16 bg-[#000000] border border-[#2A2A2A] rounded-3xl p-8">
            <h2 className="font-sans font-medium text-[clamp(20px,3vw,28px)] leading-snug tracking-[-0.02em] mb-6">
              {alt.rich.workflow.title}
            </h2>
            <ol className="flex flex-col gap-4 list-none counter-reset-none">
              {alt.rich.workflow.steps.map((step, i) => (
                <li key={i} className="flex items-start gap-4">
                  <span className="font-mono text-[11px] text-[#FFB800] border border-[#FFB800] rounded-full w-6 h-6 grid place-items-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span className="text-sm text-[#A8A8A8] leading-[1.6]">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Example prompts — long-tail + product demonstration */}
        {alt.rich?.examplePrompts && alt.rich.examplePrompts.length > 0 && (
          <div className="mt-16">
            <h2 className="font-sans font-medium text-[clamp(26px,3.5vw,40px)] leading-tight tracking-[-0.02em] mb-3">
              Example prompts to try in {SITE_NAME}.
            </h2>
            <p className="text-sm text-[#A8A8A8] leading-[1.6] max-w-[680px] mb-8">
              Copy one of these to see how {SITE_NAME} turns a description into a
              high-fidelity screen.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px]">
              {alt.rich.examplePrompts.map((ep) => (
                <div
                  key={ep.title}
                  className="bg-[#000000] border border-[#2A2A2A] rounded-3xl p-7"
                >
                  <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#FFB800] mb-3">
                    {ep.title}
                  </div>
                  <p className="text-sm text-[#C4C4C4] leading-[1.6] font-mono">
                    &ldquo;{ep.prompt}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Honest "when Lateron is NOT the right alternative" — trust signal */}
        {alt.rich?.whenNotUs && alt.rich.whenNotUs.length > 0 && (
          <div className="mt-16 bg-[#000000] border border-[#2A2A2A] rounded-3xl p-8">
            <h2 className="font-sans font-medium text-[clamp(20px,3vw,28px)] leading-snug tracking-[-0.02em] mb-3">
              When {SITE_NAME} is not the right {alt.name} alternative
            </h2>
            <p className="text-sm text-[#A8A8A8] leading-[1.6] max-w-[680px] mb-6">
              To be straight about it — {alt.name} is the better choice in these
              cases:
            </p>
            <ul className="flex flex-col gap-3 list-none">
              {alt.rich.whenNotUs.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="text-[#5C5C5C] mt-0.5 shrink-0">✕</span>
                  <span className="text-sm text-[#A8A8A8] leading-[1.5]">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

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

          {/* Second Q&A block (rich pages) — more long-tail / AEO surface */}
          {extraFaqs.length > 0 && (
            <div className="mt-[18px] grid grid-cols-1 gap-[18px]">
              {extraFaqs.map((f, i) => (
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
          )}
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
