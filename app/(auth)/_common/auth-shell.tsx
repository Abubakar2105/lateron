/**
 * app/(auth)/_common/auth-shell.tsx
 *
 * Shared two-column shell for the dedicated /sign-in and /sign-up pages.
 *
 * Left: a branded persuasion panel (headline, value props, social proof) that
 * encourages the visitor to create an account — mirrors the landing page's
 * dark + amber system and Fraunces italic accent.
 * Right: the framed card that hosts Clerk's <SignIn /> / <SignUp /> widget.
 *
 * Server Component — purely presentational, so it renders on the server and the
 * Clerk widget (a Client Component) is passed in as `children`.
 */

import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";

const VALUE_PROPS = [
  "A high-fidelity mockup from a single sentence",
  "iOS, Android & web — correct conventions every time",
  "Export production-ready PNGs in one click",
];

export default function AuthShell({
  eyebrow,
  headlineTop,
  headlineAccent,
  subcopy,
  children,
}: {
  // Mono section label, e.g. "// welcome back" or "// create account".
  eyebrow: string;
  headlineTop: string;
  // The Fraunces italic accent word that closes the headline.
  headlineAccent: string;
  subcopy: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#020202] text-[#FAFAFA] font-sans antialiased flex flex-col lg:flex-row overflow-x-hidden">
      {/* ── Left: persuasion panel (desktop only — mobile shows just the auth card) ── */}
      <aside className="relative hidden lg:flex lg:w-[46%] lg:min-h-screen flex-col justify-between overflow-hidden border-b lg:border-b-0 lg:border-r border-[#2A2A2A] px-6 py-8 sm:px-10 lg:px-14 lg:py-12">
        {/* Ambient amber glow, echoing the landing hero. */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 -left-24 h-[420px] w-[420px] rounded-full bg-[#FFB800] opacity-[0.10] blur-[100px]"
        />

        {/* Brand + back link */}
        <div className="relative flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 font-semibold text-[15px] tracking-[-0.01em]">
            <div className="grid h-6 w-6 place-items-center rounded-md bg-[#FFB800] font-mono text-[13px] font-bold text-[#0A0A0A]">
              L
            </div>
            <span>
              Lateron<span className="text-[#FFB800]"> . </span>AI
            </span>
          </Link>
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] text-[#A8A8A8] transition-colors hover:text-[#FAFAFA]"
          >
            <ArrowLeft className="size-3.5" />
            Back home
          </Link>
        </div>

        {/* Persuasion copy */}
        <div className="relative my-10 lg:my-0 max-w-[440px]">
          <div className="mb-5 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#FFB800] before:text-[#FFB800] before:content-['→']">
            {eyebrow}
          </div>
          <h1 className="font-sans text-[clamp(32px,4.4vw,52px)] font-semibold leading-[1.02] tracking-[-0.03em] text-[#FAFAFA]">
            {headlineTop}{" "}
            <span className="font-['Fraunces'] font-light italic text-[#FFB800]">
              {headlineAccent}
            </span>
          </h1>
          <p className="mt-5 max-w-[400px] text-[15px] leading-[1.55] text-[#C4C4C4]">
            {subcopy}
          </p>

          <ul className="mt-8 space-y-3.5">
            {VALUE_PROPS.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-[rgba(255,184,0,0.12)]">
                  <Check className="size-3 text-[#FFB800]" strokeWidth={3} />
                </span>
                <span className="text-[14px] leading-[1.45] text-[#A8A8A8]">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Social proof footer */}
        <div className="relative flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[#5C5C5C]">
          <span className="inline-block size-1.5 rounded-full bg-[#FFB800] shadow-[0_0_10px_rgba(255,184,0,0.7)]" />
          Trusted by thousands of designers shipping faster
        </div>
      </aside>

      {/* ── Right: Clerk widget ── */}
      <main className="flex flex-1 min-w-0 flex-col items-center justify-center px-6 py-10 sm:px-10 lg:py-12">
        <div className="w-full max-w-[400px] min-w-0">
          {/* Mobile-only header: gives context (brand, what they're signing into,
              value props, a way back) since the desktop persuasion panel is hidden. */}
          <div className="mb-6 lg:hidden">
            <div className="mb-6 flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2.5 font-semibold text-[15px] tracking-[-0.01em]">
                <div className="grid h-6 w-6 place-items-center rounded-md bg-[#FFB800] font-mono text-[13px] font-bold text-[#0A0A0A]">
                  L
                </div>
                <span>
                  Lateron<span className="text-[#FFB800]"> . </span>AI
                </span>
              </Link>
              <Link
                href="/"
                className="flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] text-[#A8A8A8] transition-colors hover:text-[#FAFAFA]"
              >
                <ArrowLeft className="size-3.5" />
                Back
              </Link>
            </div>

            <div className="mb-3 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#FFB800] before:text-[#FFB800] before:content-['→']">
              {eyebrow}
            </div>
            <h1 className="font-sans text-[28px] font-semibold leading-[1.05] tracking-[-0.02em] text-[#FAFAFA]">
              {headlineTop}{" "}
              <span className="font-['Fraunces'] font-light italic text-[#FFB800]">
                {headlineAccent}
              </span>
            </h1>
            <p className="mt-3 text-[14px] leading-[1.5] text-[#C4C4C4]">{subcopy}</p>

            <ul className="mt-5 space-y-2.5">
              {VALUE_PROPS.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-[rgba(255,184,0,0.12)]">
                    <Check className="size-3 text-[#FFB800]" strokeWidth={3} />
                  </span>
                  <span className="text-[13px] leading-[1.4] text-[#A8A8A8]">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[20px] border-0 bg-transparent p-0 shadow-none sm:border sm:border-[#2A2A2A] sm:bg-[#000000] sm:p-8 sm:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7)]">
            {children}
          </div>

          {/* Mobile-only trust footer, mirroring the desktop panel's social proof. */}
          <div className="mt-6 flex items-center justify-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C5C5C] lg:hidden">
            <span className="inline-block size-1.5 rounded-full bg-[#FFB800] shadow-[0_0_10px_rgba(255,184,0,0.7)]" />
            Trusted by thousands of designers
          </div>
        </div>
      </main>
    </div>
  );
}
