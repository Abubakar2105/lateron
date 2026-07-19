// Server Component: this is a purely presentational marketing page (no state,
// handlers, or effects), so it renders fully on the server for fast first paint
// and crawlable SEO. The interactive Header is a Client Component child, which
// a Server Component can render directly.
import ReactDOM from 'react-dom';
import Image from 'next/image';
import { RegisterLink } from '@kinde-oss/kinde-auth-nextjs/components';
import Header from './header';
import LandingPromptBox from './landing-prompt-box';
import PlanCta from './plan-cta';
import Reveal from './reveal';
import TrackView from './track-view';

// Single source of truth for the FAQ. The visible <section> below and the
// FAQPage JSON-LD are both generated from this array so they can never drift —
// Google requires the structured data to mirror the on-page Q&A exactly.
// Answers are grounded in facts verified against the code (see LATERON_FACTS
// in lib/alternatives.ts): one design per generation, PNG download, $9/$30
// plans with credit costs. No SVG/PDF, "4 variations", or "commercial rights"
// claims — those were unverified marketing copy and were removed.
const faqs = [
  {
    q: 'What is Lateron?',
    a: 'Lateron is an AI design agent. You describe your vision in plain text and it generates high-fidelity, ready-to-share UI mockups in seconds — every layout, palette, and component fully realized.',
  },
  {
    q: 'How does Lateron work?',
    a: 'Type what you want to design. Lateron reads your prompt for layout, type scale, color, and platform conventions, then generates a high-fidelity mockup. You can refine it with follow-up prompts until it is right.',
  },
  {
    q: 'What formats can I export to?',
    a: 'You can download your designs as PNG.',
  },
  {
    q: 'Which platforms does Lateron design for?',
    a: 'You can generate mockups for mobile app screens, web pages, and dashboards, each following the layout conventions of that platform.',
  },
  {
    q: 'How much does Lateron cost?',
    a: 'Lateron offers two plans: Pro at $9/month with 50 generation credits, and Ultimate at $30/month with 200 generation credits. Each generation uses one credit and each edit uses half a credit.',
  },
];

export default function Landing() {
  // The hero LCP is the /back.webp CSS background on the section below. A
  // background-image is only discovered after CSS parses, delaying the fetch.
  // Preloading it (emits <link rel="preload" as="image" fetchpriority="high">
  // into <head>) lets the browser start the request during initial HTML parse,
  // pulling the largest-contentful paint earlier. Safe in an RSC.
  ReactDOM.preload('/back.webp', { as: 'image', fetchPriority: 'high' });

  return (
    <div className="min-h-screen bg-[#020202] text-[#FAFAFA] font-sans antialiased overflow-x-hidden relative">

     {/* The "/" route redirects authenticated users to the dashboard, so the
         landing page only ever renders for logged-out visitors. */}
     <Header isAuthenticated={false} />

      {/* Hero Section */}
      <section className="relative z-[2] px-5 sm:px-8 md:px-12 pt-14 sm:pt-20 pb-16 max-w-[1480px] mx-auto">
        <div className="absolute inset-0 z-[-1]">
          <div 
            className="absolute inset-0 bg-cover -z-1 bg-center bg-no-repeat "
            style={{ backgroundImage: "url('/back.webp')" }}
          ></div>
          <div className="absolute inset-0 from-[#020202] via-[rgba(2,2,2,0.7)] to-[#020202]"></div>
        </div>
        
        <div className="flex justify-between items-start mb-16 flex-wrap gap-6">
          <div className="font-mono text-[11px] text-[#ffffff] uppercase tracking-[0.12em]">
            [ <span className="text-[#FFB800]">01</span> / LANDING.HERO ]
          </div>
        </div>

        <div className="flex  items-center justify-center">
          <div className="relative">
            <h1 className="font-sans font-semibold text-[clamp(48px,6.4vw,92px)] leading-[0.95] tracking-[-0.04em] text-[#FAFAFA] mb-7">
              create designs<br />
              in <span className="font-['Fraunces'] italic font-light text-[#FFB800] tracking-[-0.02em]">seconds</span>,<br />
              <span className="relative text-[#5C5C5C] after:content-[''] after:absolute after:left-[-4px] after:right-[-4px] after:top-[52%] after:h-1 after:bg-[#FFB800] after:rotate-[-2deg] after:rounded-sm">not</span> days.
            </h1>

            <p className="text-base leading-[1.55] text-[#A8A8A8] max-w-120 mb-9">
              Describe your vision in plain text. Lateron generates <strong className="text-[#FAFAFA] font-medium">high-fidelity, ready-to-share UI mockups</strong> — every layout, palette, and component fully realized, exportable in a click.
            </p>

            <LandingPromptBox />
          </div>
        </div>
      </section>
    
      <section className="relative z-[2] px-5 sm:px-8 md:px-12 py-12 sm:py-16 pb-20 max-w-[1480px] mx-auto">
        <Reveal className="flex justify-between items-end mb-12 flex-wrap gap-6">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text- mb-4 flex items-center gap-2 before:content-['→'] before:text-[#FFB800]">
              // 02 — capabilities
            </div>
            <h2 className="font-sans font-medium text-[clamp(32px,4vw,56px)] leading-none tracking-[-0.03em] text-[#FAFAFA] max-w-[720px]">
              From prompt to<br />
              <span className="font-['Fraunces'] italic font-light text-[#FFB800]">exportable</span> in one keystroke.
            </h2>
          </div>
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#5C5C5C]">
            [ 06 capabilities ]
          </div>
        </Reveal>

        <Reveal delay={80} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr] gap-[18px] lg:min-h-[620px]">
          {/* Feature 1 - Main */}
          <div className="lg:row-span-2 bg-gradient-to-b from-[#000000] to-[#000000] border border-[#2A2A2A] rounded-3xl p-8 relative overflow-hidden transition-all hover:border-[#3A3A3A] hover:-translate-y-0.5">
            <div className="font-mono text-[11px] text-[#5C5C5C] mb-6">// 01</div>
            <h3 className="font-sans font-medium text-[32px] leading-[1.1] tracking-[-0.02em] mb-3">
              Natural language<br />to exportable UI.
            </h3>
            <p className="text-sm text-[#A8A8A8] leading-[1.5] max-w-[360px]">
              Type what you want. Lateron interprets layout, type scale, color theory, and platform conventions — iOS, Android, web.
            </p>
            <div className="relative mt-7 h-[320px] bg-[#020202] border border-[#2A2A2A] rounded-2xl p-5 overflow-hidden">
              <div className="font-mono text-[11px] text-[#A8A8A8] mb-1.5 flex items-center gap-2">
                <span className="text-[#FFB800]">→</span> generating <span className="text-[#FFB800]">"fintech dashboard"</span>
              </div>
              <div className="font-mono text-[11px] text-[#A8A8A8] mb-1.5 flex items-center gap-2">
                <span className="text-[#FFB800]">→</span> parsing intent
              </div>
              <div className="font-mono text-[11px] text-[#A8A8A8] mb-1.5 flex items-center gap-2">
                <span className="text-[#FFB800]">→</span> composing variations <span className="text-[#FFB800]">████████</span> 87%
              </div>
              <div className="font-mono text-[11px] text-[#A8A8A8] mb-1.5 flex items-center gap-2">
                <span className="text-[#FFB800]">→</span> preparing for export
              </div>
              <div className="mt-[18px] h-1 bg-[#030303] rounded-full overflow-hidden relative">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#FFB800] to-transparent animate-loading" />
              </div>
              <div className="absolute bottom-5 left-5 right-5 grid grid-cols-4 gap-2">
                {[
                  { active: true, gradient: 'linear-gradient(135deg, #FF2D87, #FFB800)' },
                  { active: true, gradient: 'linear-gradient(135deg, #FFE8DD, #FF2D87)' },
                  { active: true, gradient: 'linear-gradient(135deg, #FFB800, #FFE8DD)' },
                  { active: true, gradient: 'linear-gradient(135deg, #0A0A0A, #FAFAFA)' },
                  { active: false, text: 'v5' },
                  { active: false, text: 'v6' },
                  { active: false, text: 'v7' },
                  { active: false, text: 'v8' }
                ].map((tile, i) => (
                  <div
                    key={i}
                    className={`aspect-square bg-[#000000] border rounded-lg grid place-items-center font-mono text-[9px] relative overflow-hidden ${
                      tile.active ? 'border-[#FFB800] text-[#FFB800] bg-[rgba(255,45,135,0.12)]' : 'border-[#2A2A2A] text-[#5C5C5C]'
                    }`}
                  >
                    {tile.active ? (
                      <div className="w-[60%] h-[50%] rounded-md opacity-70" style={{ background: tile.gradient }} />
                    ) : (
                      tile.text
                    )}
                    {tile.active && (
                      <span className="absolute top-1 right-1 text-[9px]">✓</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Feature 2 */}
          <div className="bg-[#000000] border border-[#2A2A2A] rounded-3xl p-8 relative overflow-hidden transition-all hover:border-[#3A3A3A] hover:-translate-y-0.5">
            <div className="font-mono text-[11px] text-[#5C5C5C] mb-6">// 02</div>
            <h3 className="font-sans font-medium text-2xl leading-[1.1] tracking-[-0.02em] mb-3">
              Refine until it&apos;s right.
            </h3>
            <p className="text-sm text-[#A8A8A8] leading-[1.5] max-w-[360px]">
              Start from a prompt, then adjust with follow-up prompts until the design lands.
            </p>
            <div className="absolute bottom-6 right-6">
              <div className="w-16 h-16 border-[1.5px] border-dashed border-[#FFB800] rounded-[14px] relative -rotate-6 before:content-[''] before:absolute before:w-6 before:h-0.5 before:bg-[#FFB800] before:top-[30px] before:left-5 after:content-[''] after:absolute after:w-3.5 after:h-3.5 after:border-[1.5px] after:border-[#FFB800] after:bg-transparent after:rounded-full after:top-[18px] after:left-3.5" />
            </div>
          </div>

          {/* Feature 3 */}
          <div className="bg-[#000000] border border-[#2A2A2A] rounded-3xl p-8 relative overflow-hidden transition-all hover:border-[#3A3A3A] hover:-translate-y-0.5">
            <div className="font-mono text-[11px] text-[#5C5C5C] mb-6">// 03</div>
            <h3 className="font-sans font-medium text-2xl leading-[1.1] tracking-[-0.02em] mb-3">
              Pixel-perfect mockups.
            </h3>
            <p className="text-sm text-[#A8A8A8] leading-[1.5] max-w-[360px]">
              Every element precisely placed with industry-standard spacing and alignment.
            </p>
            <div className="absolute bottom-6 right-6 w-16 h-16 relative">
              <div className="absolute inset-0 border-[1.5px] border-[#FFE8DD] rounded-xl -rotate-12 -translate-x-1 -translate-y-1" />
              <div className="absolute inset-0 border-[1.5px] border-[#FFE8DD] rounded-xl" />
              <div className="absolute inset-0 border-[1.5px] border-[#FFE8DD] rounded-xl rotate-12 translate-x-1 translate-y-1" />
            </div>
          </div>

          {/* Feature 4 - Export options */}
          <div className="bg-[#000000] border border-[#2A2A2A] rounded-3xl p-8 relative overflow-hidden transition-all hover:border-[#3A3A3A] hover:-translate-y-0.5">
            <div className="font-mono text-[11px] text-[#5C5C5C] mb-6">// 04</div>
            <h3 className="font-sans font-medium text-2xl leading-[1.1] tracking-[-0.02em] mb-3">
              Download your designs.
            </h3>
            <p className="text-sm text-[#A8A8A8] leading-[1.5] max-w-[360px]">
              Export any mockup as a high-resolution PNG, ready to share or drop into a deck.
            </p>
            <div className="mt-5 bg-[#000000] border border-[#2A2A2A] rounded-xl p-3.5">
              {[
                { name: 'format', type: 'PNG', value: 'high-res' },
              ].map((format, i) => (
                <div key={i} className="flex items-center gap-2 py-1.5 font-mono text-[10px] text-[#A8A8A8]">
                  <span className="text-[#5C5C5C] w-14 shrink-0">{format.name}</span>
                  <span className="w-3.5 h-3.5 rounded border border-[#2A2A2A] bg-[#FFB800]" />
                  <span className="text-[#FAFAFA]">{format.type}</span>
                  <span className="text-[#5C5C5C] ml-auto">{format.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Feature 5 */}
          <div className="bg-[#000000] border border-[#2A2A2A] rounded-3xl p-8 relative overflow-hidden transition-all hover:border-[#3A3A3A] hover:-translate-y-0.5">
            <div className="font-mono text-[11px] text-[#5C5C5C] mb-6">// 05</div>
            <h3 className="font-sans font-medium text-2xl leading-[1.1] tracking-[-0.02em] mb-3">
              Platform-specific outputs.
            </h3>
            <p className="text-sm text-[#A8A8A8] leading-[1.5] max-w-[360px]">
              Generate mockups tailored for iOS, Android, or web with correct conventions.
            </p>
            <div className="flex gap-1.5 mt-5">
              {['iOS', 'Android', 'Web'].map((platform, i) => (
                <div
                  key={i}
                  className="px-3 py-1.5 rounded-lg border border-[#2A2A2A] bg-[#000000] text-[#A8A8A8] text-xs font-mono"
                >
                  {platform}
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* Showcase Section */}
      <section id="gallery" className="relative z-[2] scroll-mt-24 px-5 sm:px-8 md:px-12 py-14 sm:py-20 max-w-[1480px] mx-auto">
        <Reveal className="flex justify-between items-end mb-12 flex-wrap gap-6">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#FFB800] mb-4 flex items-center gap-2 before:content-['→'] before:text-[#FFB800]">
              // 03 — made with Lateron
            </div>
            <h2 className="font-sans font-medium text-[clamp(32px,4vw,56px)] leading-none tracking-[-0.03em] text-[#FAFAFA] max-w-[720px]">
              Designs that<br />
              <span className="font-['Fraunces'] italic font-light text-[#FFB800]">actually ship.</span>
            </h2>
          </div>
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#5C5C5C]">
            [ real outputs ]
          </div>
        </Reveal>

      <Reveal delay={80} className="grid grid-cols-1 md:grid-cols-12 gap-[18px] mt-12">
  {[
    {
      col: 'md:col-span-7',
      label: '// fitness · mobile',
      title: 'Runway',
      desc: 'iOS fitness tracker',
      img: '/a.webp',
      width: 1721,
      height: 914,
    },
    {
      col: 'md:col-span-5',
      label: '// fintech · web app',
      title: 'Payday',
      desc: 'Gen-Z banking dashboard',
      img: '/b.webp',
      width: 1199,
      height: 1312,
    },
    {
      col: 'md:col-span-5',
      label: '// brand · identity',
      title: 'Matcha',
      desc: 'Warm e-commerce brand',
      img: '/c.webp',
      width: 1024,
      height: 1536,
    },
    {
      col: 'md:col-span-7',
      label: '// saas · desktop',
      title: 'Stackflow',
      desc: 'Project management suite',
      img: '/d.webp',
      width: 1024,
      height: 1536,
    }
  ].map((item, i) => (
    <div
      key={i}
      className={`${item.col} group transition-all duration-300 hover:-translate-y-0.5`}
    >
      {/* next/image: below the fold, so lazy-loaded by default (no priority).
          Explicit width/height reserve aspect-ratio space to prevent CLS; the
          responsive `sizes` lets Next serve appropriately-scaled AVIF/WebP
          instead of the full-resolution source. */}
      <Image
        src={item.img}
        alt={`${item.title} — ${item.desc}, a UI mockup made with Lateron`}
        width={item.width}
        height={item.height}
        sizes="(max-width: 768px) 100vw, (max-width: 1480px) 50vw, 720px"
        className="w-full h-auto rounded-[20px] transition-transform duration-500 group-hover:scale-[1.01]"
      />
    </div>
  ))}
</Reveal>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="relative z-[2] scroll-mt-24 px-5 sm:px-8 md:px-12 py-14 sm:py-20 max-w-[1480px] mx-auto">
        {/* Fires once when pricing scrolls into view — tells "reached pricing"
            apart from "never saw it", which reframes any low plan-click rate. */}
        <TrackView event="pricing-section-view" />
        <Reveal className="flex justify-between items-end mb-12 flex-wrap gap-6">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#FFB800] mb-4 flex items-center gap-2 before:content-['→'] before:text-[#FFB800]">
              // 04 — pricing
            </div>
            <h2 className="font-sans font-medium text-[clamp(32px,4vw,56px)] leading-none tracking-[-0.03em] text-[#FAFAFA] max-w-[720px]">
              Simple, transparent<br />
              <span className="font-['Fraunces'] italic font-light text-[#FFB800]">pricing.</span>
            </h2>
          </div>
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#5C5C5C]">
            [ 02 plans ]
          </div>
        </Reveal>

        <Reveal delay={80} className="grid grid-cols-1 md:grid-cols-2 gap-[18px] mt-12">
          {/* Pro Plan */}
          <div className="bg-[#000000] border border-[#2A2A2A] rounded-3xl p-8 relative overflow-hidden transition-all hover:border-[#3A3A3A] hover:-translate-y-0.5">
            <div className="font-mono text-[11px] text-[#5C5C5C] mb-4">// PRO</div>
            <div className="flex items-baseline gap-1 mb-6">
              <span className="font-sans font-semibold text-[56px] leading-none tracking-[-0.03em]">$9</span>
              <span className="font-mono text-[12px] text-[#5C5C5C]">/month</span>
            </div>
            <p className="text-sm text-[#A8A8A8] leading-[1.5] mb-8 max-w-[320px]">
              Perfect for individual designers and freelancers who need high-quality mockups on demand.
            </p>
            <PlanCta
              plan="PRO"
              label="Get started with Pro"
              umamiEvent="pro-plan-click-landingPage"
              className="w-full font-sans text-[13px] font-semibold px-4 py-[11px] rounded-[12px] border-none cursor-pointer transition-all hover:-translate-y-0.5 bg-transparent text-[#FFB800] border border-[#FFB800] hover:bg-[rgba(255,184,0,0.08)]"
            />
            <div className="space-y-3">
              {[
              "50 generation credits per month",
      "Commercial usage rights",
      "Standard 4K upscaling",
      "Priority Rendering"
              ].map((feature, i) => (
                <div key={i} className="flex items-start gap-3">
                  <svg className="w-4 h-4 text-[#FFB800] mt-0.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
                  <span className="text-sm text-[#A8A8A8]">{feature}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Ultimate Plan */}
          <div className="bg-[#000000] border border-[#FFB800] rounded-3xl p-8 relative overflow-hidden transition-all hover:-translate-y-0.5">
            <div className="absolute top-0 right-0 bg-[#FFB800] text-[#0A0A0A] font-mono text-[10px] uppercase tracking-[0.1em] px-4 py-1.5 rounded-bl-xl">
              Popular
            </div>
            <div className="font-mono text-[11px] text-[#FFB800] mb-4">// ULTIMATE</div>
            <div className="flex items-baseline gap-1 mb-6">
              <span className="font-sans font-semibold text-[56px] leading-none tracking-[-0.03em]">$30</span>
              <span className="font-mono text-[12px] text-[#5C5C5C]">/month</span>
            </div>
            <p className="text-sm text-[#A8A8A8] leading-[1.5] mb-8 max-w-[320px]">
              For design teams and agencies that need unlimited access and premium features.
            </p>
            <PlanCta
              plan="ULTIMATE"
              label="Get started with Ultimate"
              umamiEvent="ultimate-plan-click-landingPage"
              className="w-full font-sans text-[13px] font-semibold px-4 py-[11px] rounded-[12px] border-none cursor-pointer transition-all hover:-translate-y-0.5 bg-[#FFB800] text-[#0A0A0A] shadow-[0_4px_16px_-4px_rgba(255,184,0,0.35)]"
            />
            <div className="space-y-3">
              {[
                  "200 generation credits per month",
      "Commercial usage rights",
      "Standard 4K upscaling",
      "Priority Rendering",
              ].map((feature, i) => (
                <div key={i} className="flex items-start gap-3">
                  <svg className="w-4 h-4 text-[#FFB800] mt-0.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
                  <span className="text-sm text-[#A8A8A8]">{feature}</span>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="relative z-[2] scroll-mt-24 px-5 sm:px-8 md:px-12 py-14 sm:py-20 max-w-[1480px] mx-auto">
        <Reveal className="flex justify-between items-end mb-12 flex-wrap gap-6">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#FFB800] mb-4 flex items-center gap-2 before:content-['→'] before:text-[#FFB800]">
              // 05 — faq
            </div>
            <h2 className="font-sans font-medium text-[clamp(32px,4vw,56px)] leading-none tracking-[-0.03em] text-[#FAFAFA] max-w-[720px]">
              Questions,<br />
              <span className="font-['Fraunces'] italic font-light text-[#FFB800]">answered.</span>
            </h2>
          </div>
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#5C5C5C]">
            [ {faqs.length.toString().padStart(2, '0')} questions ]
          </div>
        </Reveal>

        <Reveal delay={80} className="grid grid-cols-1 md:grid-cols-2 gap-[18px] mt-12">
          {faqs.map((item, i) => (
            <div
              key={i}
              className="bg-[#000000] border border-[#2A2A2A] rounded-3xl p-8 transition-all hover:border-[#3A3A3A] hover:-translate-y-0.5"
            >
              <div className="font-mono text-[11px] text-[#5C5C5C] mb-4">
                // {(i + 1).toString().padStart(2, '0')}
              </div>
              <h3 className="font-sans font-medium text-xl leading-[1.25] tracking-[-0.02em] mb-3 text-[#FAFAFA]">
                {item.q}
              </h3>
              <p className="text-sm text-[#A8A8A8] leading-[1.55]">{item.a}</p>
            </div>
          ))}
        </Reveal>
      </section>

      {/* FAQPage structured data — co-located with the visible FAQ (scoped to
          this page, not the global layout) and generated from the same `faqs`
          array so schema and on-page copy always match. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faqs.map((item) => ({
              '@type': 'Question',
              name: item.q,
              acceptedAnswer: { '@type': 'Answer', text: item.a },
            })),
          }),
        }}
      />

      {/* CTA Section */}
      <section className="relative z-[2] px-5 sm:px-8 md:px-12 py-16 sm:py-24 max-w-[1480px] mx-auto">
        <Reveal className="bg-[#FFB800] text-black rounded-[24px] sm:rounded-[32px] px-6 py-12 sm:px-12 md:px-20 sm:py-20 relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-[400px] h-[400px] bg-[#e62e00] rounded-full opacity-40 blur-[80px]" />
          <h2 className="font-sans font-medium text-[clamp(40px,5.5vw,80px)] leading-[0.95] tracking-[-0.04em] relative max-w-[900px] mb-6">
            Start designing<br />
            <span className="font-['Fraunces'] italic font-light">with Lateron.</span>
          </h2>
          <p className="text-base max-w-[480px] mb-9 relative text-[rgba(10,10,10,0.7)]">
            Join thousands of designers shipping faster
          </p>
          <div className="flex gap-3 items-center relative">
            <RegisterLink>
              <button data-umami-event="cta-register" className="font-sans text-[13px] font-semibold px-4 py-[9px] rounded-full border-none cursor-pointer transition-all hover:-translate-y-0.5 bg-[#0A0A0A] text-[#FFB800] shadow-[0_0_0_1px_#0A0A0A,0_8px_24px_-8px_rgba(0,0,0,0.3)] hover:shadow-[0_0_0_1px_#0A0A0A,0_12px_28px_-6px_rgba(0,0,0,0.4)] flex items-center gap-1.5">
                Get started
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </button>
            </RegisterLink>
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="relative z-[2] border-t border-[#2A2A2A] px-5 sm:px-8 md:px-12 pt-12 sm:pt-16 pb-8 max-w-[1480px] mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-[2fr_1fr_1fr] gap-10 md:gap-16 mb-12 md:mb-16">
          <div>
            <h4 className="font-sans font-medium text-[28px] tracking-[-0.02em] mb-4 max-w-[320px] leading-[1.1]">
              Design that <span className="font-['Fraunces'] italic text-[#FFB800]">ships</span>.
            </h4>
            <p className="text-[13px] text-[#5C5C5C] max-w-[320px] leading-[1.5]">
              Lateron AI helps teams go from idea to high-fidelity mockups in seconds, not days.
            </p>
          </div>
          
          {[
            {
              title: 'Navigation',
              links: [
                { label: 'Home', href: '/' },
                { label: 'Gallery', href: '#gallery' },
                { label: 'Pricing', href: '#pricing' },
                { label: 'FAQ', href: '#faq' },
                { label: 'Alternatives', href: '/alternatives' },
              ],
            },
            {
              title: 'Contact',
              links: [
                { label: 'Contact us', href: 'mailto:abubakar16350@gmail.com' },
              ],
            },
          ].map((col) => (
            <div key={col.title}>
              <h5 className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-5">
                {col.title}
              </h5>
              <ul className="list-none">
                {col.links.map((link) => (
                  <li key={link.label} className="mb-2.5">
                    <a href={link.href} className="text-sm text-[#A8A8A8] no-underline transition-colors hover:text-[#FAFAFA]">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex justify-between items-center pt-7 border-t border-[#2A2A2A] font-mono text-[11px] uppercase tracking-[0.1em] text-[#5C5C5C] flex-wrap gap-4">
          <span>© 2026 Lateron AI. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}