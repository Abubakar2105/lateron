/**
 * HeroOutputFrame — the "output" half of the hero.
 *
 * The hero's thesis is a transformation: a sentence goes in (the prompt box on
 * the left), an interface comes out (this frame on the right). So this is NOT a
 * screenshot — it's a small, real, DOM-rendered app mockup with its own chrome,
 * so it reads as something Lateron *produced*, live, from the prompt shown on
 * the left. An export filename chip closes the loop back to "exportable in a
 * click." Purely presentational, so it stays a Server Component.
 *
 * Motion is deliberately minimal: a slow ambient float on the whole frame and a
 * one-shot amber sweep on the header bar. Both are gated behind reduced-motion
 * in globals.css.
 */
export default function HeroOutputFrame() {
  return (
    <div className="relative">
      {/* Filename chip — ties the frame back to "exportable in a click". */}
      <div className="absolute -top-3 right-6 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E0E0E] border border-[#2A2A2A] font-mono text-[10px] text-[#A8A8A8] shadow-lg shadow-black/40">
        <span className="w-1.5 h-1.5 rounded-full bg-[#FFB800]" />
        runway-home.png
      </div>

      {/* The generated interface — a fitness app home screen (matches the
          "Runway" mockup in the gallery, so the story is consistent). */}
      <div className="hero-float relative rounded-[22px] border border-[#2A2A2A] bg-[#0A0A0A] p-3 shadow-2xl shadow-black/60">
        <div className="rounded-[16px] overflow-hidden bg-[#050505] border border-[#1C1C1C]">
          {/* App status/chrome bar */}
          <div className="relative flex items-center justify-between px-5 pt-4 pb-3 overflow-hidden">
            <span className="font-mono text-[11px] text-[#FAFAFA]">9:41</span>
            <div className="flex items-center gap-1.5">
              <span className="w-4 h-1.5 rounded-sm bg-[#3A3A3A]" />
              <span className="w-4 h-1.5 rounded-sm bg-[#3A3A3A]" />
              <span className="w-6 h-2.5 rounded-[3px] border border-[#3A3A3A]" />
            </div>
          </div>

          {/* Greeting + avatar */}
          <div className="flex items-start justify-between px-5 pt-2">
            <div>
              <div className="text-[11px] text-[#5C5C5C] font-mono uppercase tracking-[0.1em]">Tuesday</div>
              <div className="text-[22px] font-semibold tracking-[-0.02em] text-[#FAFAFA] leading-tight mt-1">
                Morning, Alex
              </div>
            </div>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#FFB800] to-[#FF2D87]" />
          </div>

          {/* Hero ring stat */}
          <div className="mx-5 mt-4 rounded-2xl bg-gradient-to-br from-[#171717] to-[#0C0C0C] border border-[#232323] p-4 flex items-center gap-4">
            <div className="relative w-16 h-16 shrink-0">
              <div className="absolute inset-0 rounded-full [background:conic-gradient(#FFB800_0deg_260deg,#232323_260deg_360deg)]" />
              <div className="absolute inset-[6px] rounded-full bg-[#0C0C0C] grid place-items-center">
                <span className="text-[13px] font-semibold text-[#FAFAFA]">72%</span>
              </div>
            </div>
            <div className="flex-1">
              <div className="text-[13px] font-medium text-[#FAFAFA]">Daily goal</div>
              <div className="text-[11px] text-[#A8A8A8] mt-0.5">7,240 / 10,000 steps</div>
              <div className="mt-2 h-1.5 rounded-full bg-[#232323] overflow-hidden">
                <div className="h-full w-[72%] rounded-full bg-gradient-to-r from-[#FFB800] to-[#FF2D87]" />
              </div>
            </div>
          </div>

          {/* Two stat tiles */}
          <div className="mx-5 mt-3 grid grid-cols-2 gap-3">
            {[
              { label: 'Distance', value: '5.2', unit: 'km' },
              { label: 'Calories', value: '412', unit: 'kcal' },
            ].map((s) => (
              <div key={s.label} className="rounded-xl bg-[#111111] border border-[#1F1F1F] p-3">
                <div className="text-[10px] text-[#5C5C5C] font-mono uppercase tracking-[0.08em]">{s.label}</div>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-[20px] font-semibold text-[#FAFAFA] tracking-[-0.02em]">{s.value}</span>
                  <span className="text-[11px] text-[#A8A8A8]">{s.unit}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Activity row */}
          <div className="mx-5 mt-3 mb-5 rounded-xl bg-[#111111] border border-[#1F1F1F] p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[rgba(255,184,0,0.12)] grid place-items-center text-[#FFB800]">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            </div>
            <div className="flex-1">
              <div className="text-[12px] font-medium text-[#FAFAFA]">Morning run</div>
              <div className="text-[10px] text-[#A8A8A8]">28 min · 4.1 km</div>
            </div>
            <div className="text-[11px] font-mono text-[#FFB800]">+120 pts</div>
          </div>
        </div>
      </div>
    </div>
  );
}
