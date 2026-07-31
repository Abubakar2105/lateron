// Server Component: this is a purely presentational marketing page (no state,
// handlers, or effects), so it renders fully on the server for fast first paint
// and crawlable SEO. The interactive Header is a Client Component child, which
// a Server Component can render directly.
import Image from 'next/image';
import { SignUpButton } from '@clerk/nextjs';
import Header from './header';
import LandingPromptBox from './landing-prompt-box';
import LandingHeroMotion, { HeroItem } from './landing-hero-motion';

import ScatterGallery from './scatter-gallery';
import PlanCta from './plan-cta';
import Reveal from './reveal';
import TrackView from './track-view';
import { FAQS as faqs } from '@/lib/landing-content';

export default function Landing({ showSignupPromotion }: { showSignupPromotion: boolean }) {
  return (
    <div className="min-h-screen bg-[#020202] text-[#FAFAFA] font-sans antialiased overflow-x-clip relative">

     {/* The "/" route redirects authenticated users to the dashboard, so the
         landing page only ever renders for logged-out visitors. */}
     <Header isAuthenticated={false} />

      {/* Hero Section — a single, centered focal point. The bg.webp image
          fills the hero behind a dark scrim so the headline and the real
          prompt box read as the page's one clear call to action. */}
      {/* Negative top margin pulls the hero up so its bg.webp renders *behind*
          the transparent, borderless navbar — letting the two blend as one
          airy surface instead of the nav sitting in its own black strip. */}
      <section className="relative z-[1] -mt-[76px] overflow-hidden min-h-[88vh] flex items-center">
        {/* Background image — the hero's visual anchor. */}
        <Image
          src="/bg.webp"
          alt=""
          aria-hidden
          fill
          priority
          sizes="100vw"
          className="object-cover object-center z-[-2] select-none pointer-events-none"
        />
        {/* Scrim: keep the image bright and airy, with just enough darkening at
            the very bottom to blend into the black page below. */}
        <div className="absolute inset-x-0 bottom-0 h-40 z-[-1] bg-gradient-to-b from-transparent to-[#020202]" />

        <div className="relative w-full px-5 sm:px-8 md:px-12 pt-28 sm:pt-44 pb-20 max-w-[1480px] mx-auto">
          <div className="mx-auto max-w-[760px] flex flex-col items-center text-center">
            {/* Soft radial scrim sitting only behind the text/CTA so the copy
                stays legible without dimming the whole photo. */}
            <div
              aria-hidden
              className="landing-ambient absolute left-1/2 top-1/2 w-[820px] h-[560px] max-w-[120vw] z-[-1] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(2,2,2,0.72),rgba(2,2,2,0.5)_45%,transparent_72%)] blur-2xl pointer-events-none"
            />

            <LandingHeroMotion>
              {showSignupPromotion && (
                <HeroItem className="mb-6 flex justify-center sm:mb-7">
                  <div className="flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-full border border-[#FFB800]/25 bg-[#0A0A0A]/70 px-3 py-2 text-[12px] shadow-[0_10px_35px_-20px_rgba(255,184,0,0.75)] backdrop-blur-xl sm:px-4">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#FFB800] font-mono text-[10px] font-bold text-[#0A0A0A]">
                      +5
                    </span>
                    <span className="text-[#D4D4D4]">
                      Create an account and get <strong className="font-semibold text-[#FAFAFA]">5 free credits</strong>
                    </span>
                    <SignUpButton>
                      <button
                        data-umami-event="signup-promotion-click"
                        className="shrink-0 font-semibold text-[#FFB800] transition-colors hover:text-[#FFD166] focus-visible:outline-none focus-visible:underline"
                      >
                        Claim now →
                      </button>
                    </SignUpButton>
                  </div>
                </HeroItem>
              )}

              <HeroItem>
                <h1 className="font-sans font-semibold text-[clamp(44px,6.2vw,84px)] leading-[0.98] tracking-[-0.04em] text-[#FAFAFA] mb-6">
                  Your idea.<br />
                  <span className="font-['Fraunces'] italic font-light text-[#FFB800] tracking-[-0.02em]">Designed</span> in seconds.
                </h1>
              </HeroItem>

              <HeroItem className="flex justify-center">
                <p className="text-[17px] leading-[1.55] text-[#C4C4C4] max-w-[520px] mb-10">
                  Describe the website you want. Lateron turns your idea into a
                  <strong className="text-[#FAFAFA] font-medium"> polished, interactive design in seconds</strong> — complete with layout,
                  copy, components, and a look that feels ready to show.
                </p>
              </HeroItem>

              <HeroItem className="w-full max-w-[600px]">
                <div id="prompt" className="w-full scroll-mt-24">
                  <LandingPromptBox />
                </div>
              </HeroItem>
            </LandingHeroMotion>
          </div>
        </div>
      </section>

      {/* Showcase Section — right-to-left marquee of real outputs, placed
          directly after the hero as social proof. */}
      <section id="gallery" className="relative z-[2] scroll-mt-24 py-14 sm:py-20">
        <Reveal className="px-5 sm:px-8 md:px-12 max-w-[1480px] mx-auto flex justify-between items-end mb-12 flex-wrap gap-6">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#FFB800] mb-4 flex items-center gap-2 before:content-['→'] before:text-[#FFB800]">
              // 02 — made with Lateron
            </div>
            <h2 className="font-sans font-medium text-[clamp(32px,4vw,56px)] leading-none tracking-[-0.03em] text-[#FAFAFA] max-w-[720px]">
              Turn a blank page<br />
              into a <span className="font-['Fraunces'] italic font-light text-[#FFB800]">website</span> in seconds.
            </h2>
          </div>
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#5C5C5C]">
            [ real outputs ]
          </div>
        </Reveal>

        <ScatterGallery
          items={[
            { img: '/a.webp',    width: 1721, height: 914,  alt: 'iOS fitness tracker screen made with Lateron' },
            { img: '/aa.webp',   width: 1024, height: 1536, alt: 'iOS mobile app screen made with Lateron' },
            { img: '/res.webp',  width: 1536, height: 1024, alt: 'Web app interface made with Lateron' },
            { img: '/c.webp',    width: 1024, height: 1536, alt: 'Warm e-commerce brand UI mockup made with Lateron' },
            { img: '/ship.webp', width: 1536, height: 1024, alt: 'Dashboard interface made with Lateron' },
            { img: '/bb.webp',   width: 1024, height: 1536, alt: 'iOS mobile app screen made with Lateron' },
            { img: '/b.webp',    width: 1199, height: 1312, alt: 'Gen-Z banking dashboard made with Lateron' },
            { img: '/cc.webp',   width: 1536, height: 1024, alt: 'Web landing experience made with Lateron' },
            { img: '/d.webp',    width: 1024, height: 1536, alt: 'Project management suite screen made with Lateron' },
          ]}
        />
      </section>

      <section className="relative z-[2] px-5 sm:px-8 md:px-12 py-12 sm:py-16 pb-20 max-w-[1480px] mx-auto">
        <Reveal className="flex justify-between items-end mb-12 flex-wrap gap-6">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text- mb-4 flex items-center gap-2 before:content-['→'] before:text-[#FFB800]">
              // 03 — capabilities
            </div>
            <h2 className="font-sans font-medium text-[clamp(32px,4vw,56px)] leading-none tracking-[-0.03em] text-[#FAFAFA] max-w-[720px]">
              From idea to<br />
              <span className="font-['Fraunces'] italic font-light text-[#FFB800]">finished design.</span>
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
              Describe it.<br />See it take shape.
            </h3>
            <p className="text-sm text-[#A8A8A8] leading-[1.5] max-w-[360px]">
              Start with an idea and get a polished website design without spending hours on a blank canvas.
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
              Make changes<br />without starting over.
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
              Polished from<br />the first draft.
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
              Take it from<br />screen to shareable.
            </h3>
            <p className="text-sm text-[#A8A8A8] leading-[1.5] max-w-[360px]">
              Download the finished design as code or a high-resolution PNG when it&apos;s ready to use or share.
            </p>
            <div className="mt-5 bg-[#000000] border border-[#2A2A2A] rounded-xl p-3.5">
              {[
                { name: 'formats', type: 'CODE + PNG', value: 'ready' },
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
              A clear direction<br />for every screen.
            </h3>
            <p className="text-sm text-[#A8A8A8] leading-[1.5] max-w-[360px]">
              Explore strong visual directions for web and mobile layouts, then keep refining the one that feels right.
            </p>
            <div className="flex gap-1.5 mt-5">
              {['Web', 'Mobile'].map((platform, i) => (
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
              Perfect for individual designers and freelancers who need high-quality interfaces on demand.
            </p>
            <PlanCta
              plan="PRO"
              label="Get started with Pro"
              umamiEvent="pro-plan-click-landingPage"
              className="w-full font-sans text-[13px] font-semibold px-4 py-[11px] rounded-[12px] border-none cursor-pointer transition-all hover:-translate-y-0.5 bg-transparent text-[#FFB800] border border-[#FFB800] hover:bg-[rgba(255,184,0,0.08)]"
            />
            <div className="space-y-3">
              {[
              "50 credits per month",
      "Interactive interface generation",
      "Source code and PNG downloads",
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
                  "200 credits per month",
      "Interactive interface generation",
      "Source code and PNG downloads",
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
            Make your next<br />
            <span className="font-['Fraunces'] italic font-light">website happen.</span>
          </h2>
          <p className="text-base max-w-[480px] mb-9 relative text-[rgba(10,10,10,0.7)]">
            Go from a rough idea to a polished design in seconds, not days.
          </p>
          <div className="flex gap-3 items-center relative">
            <SignUpButton>
              <button data-umami-event="cta-register" className="group font-sans text-[13px] font-semibold px-4 py-[9px] rounded-full border-none cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-6px_rgba(0,0,0,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0A0A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFB800] active:translate-y-px active:scale-[0.99] bg-[#0A0A0A] text-[#FFB800] shadow-[0_0_0_1px_#0A0A0A,0_8px_24px_-8px_rgba(0,0,0,0.3)] flex items-center gap-1.5">
                Get started
                <svg className="transition-transform duration-200 group-hover:translate-x-0.5" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </button>
            </SignUpButton>
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="relative z-[2] border-t border-[#2A2A2A] px-5 sm:px-8 md:px-12 pt-12 sm:pt-16 pb-8 max-w-[1480px] mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-[2fr_1fr_1fr] gap-10 md:gap-16 mb-12 md:mb-16">
          <div>
            <h4 className="font-sans font-medium text-[28px] tracking-[-0.02em] mb-4 max-w-[320px] leading-[1.1]">
              Design ideas into<br />
              <span className="font-['Fraunces'] italic text-[#FFB800]">websites that feel finished.</span>
            </h4>
            <p className="text-[13px] text-[#5C5C5C] max-w-[320px] leading-[1.5]">
              Lateron helps you turn a rough idea into a polished website design in seconds, not days.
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