"use client";

/**
 * Landing hero prompt box (logged-out).
 *
 * A visitor types a prompt and hits Design. Instead of bouncing straight out to
 * login, we play a short "generating" state on the button, then reveal a
 * blurred, locked preview styled as their finished design — with a login CTA to
 * "view results". This gives the click a payoff and communicates what Lateron
 * produces before asking anyone to sign up.
 *
 * The prompt still survives the Kinde login round-trip via localStorage
 * (setPendingPrompt) so it becomes the user's first project on return. See
 * features/project/lib/pending-prompt.ts and the dashboard claim handler.
 */

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { LoginLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { setPendingPrompt } from "@/features/project/lib/pending-prompt";
import { trackEvent } from "@/lib/umami";

type Phase = "idle" | "generating" | "result";

export default function LandingPromptBox() {
  const [prompt, setPrompt] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const trimmed = prompt.trim();
  const engagedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clear the pending "generating" timer if the component unmounts mid-run.
  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const handleChange = (value: string) => {
    setPrompt(value);
    if (!engagedRef.current && value.trim().length > 0) {
      engagedRef.current = true;
      trackEvent("hero-prompt-focus");
    }
  };

  const handleGenerate = () => {
    if (phase !== "idle") return;
    trackEvent("hero-generate-click", {
      hasPrompt: trimmed.length > 0,
      promptLength: trimmed.length,
    });
    // Stash now so it's already saved by the time they log in from the preview.
    if (trimmed) setPendingPrompt(trimmed);
    setPhase("generating");
    // Simulated render time before the locked preview is revealed.
    timerRef.current = setTimeout(() => setPhase("result"), 2200);
  };

  const handleUnlockClick = () => {
    trackEvent("hero-unlock-login-click", { promptLength: trimmed.length });
    // Ensure the prompt is stashed even if it was empty at generate time.
    if (trimmed) setPendingPrompt(trimmed);
  };

  return (
    <div className="relative bg-[#000000] border border-[#FFB800] rounded-[20px] p-3.5 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7)]">
      {phase === "result" ? (
        <LockedPreview prompt={trimmed} onLogin={handleUnlockClick} />
      ) : (
        <>
          <textarea
            autoFocus
            value={prompt}
            onChange={(e) => handleChange(e.target.value)}
            maxLength={2000}
            disabled={phase === "generating"}
            className="w-full bg-transparent border-none text-[#FAFAFA] font-sans text-[15px] leading-[1.5] resize-none px-2 py-1.5 min-h-20 outline-none placeholder:text-[#5C5C5C] disabled:opacity-60"
            placeholder="a fitness app for runners — dark mode, pink accents, and a social feed..."
          />
          <div className="flex items-center justify-between pt-3 border-t border-[#2A2A2A]">
            <div className="flex gap-1">
              {[
                <svg key="ref" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>,
                <svg key="frame" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>,
              ].map((icon, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={i === 0 ? "Attach reference" : "Frame options"}
                  className={`w-8 h-8 rounded-lg border-none cursor-pointer grid place-items-center transition-all ${i === 0 ? 'bg-[rgba(255,45,135,0.12)] text-[#FFB800]' : 'bg-transparent text-[#5C5C5C] hover:bg-[#1C1C1C] hover:text-[#FAFAFA]'}`}
                >
                  {icon}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={phase === "generating"}
              className="bg-[#FFB800] text-[#0A0A0A] border-none px-[18px] py-[9px] rounded-[10px] font-semibold text-[13px] cursor-pointer inline-flex items-center gap-2 transition-all hover:-translate-y-0.5 group disabled:cursor-wait disabled:opacity-90 disabled:hover:translate-y-0"
            >
              {phase === "generating" ? (
                <>
                  Designing
                  <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                  </svg>
                </>
              ) : (
                <>
                  Design
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-0.5 group-hover:-rotate-45"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                </>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * The "finished design" reveal: a blurred mockup behind a lock + login CTA. The
 * blur is intentional — it shows Lateron produced something without giving it
 * away, so signing in is the payoff.
 */
function LockedPreview({ prompt, onLogin }: { prompt: string; onLogin: () => void }) {
  return (
    <div className="relative overflow-hidden rounded-[14px] h-[260px] sm:h-[300px]">
      {/* Blurred mockup standing in for the just-"generated" design. */}
      <Image
        src="/bb.webp"
        alt=""
        aria-hidden
        fill
        sizes="(max-width: 768px) 90vw, 480px"
        className="object-cover blur-lg scale-110 opacity-70 select-none pointer-events-none"
      />
      <div className="absolute inset-0 bg-black/55" />

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center gap-3 px-6">
        <div className="w-11 h-11 rounded-full bg-[rgba(255,184,0,0.12)] border border-[#FFB800] grid place-items-center text-[#FFB800]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>
        <div className="font-sans font-semibold text-[17px] text-[#FAFAFA]">
          Your design is ready.
        </div>
        <p className="text-[13px] text-[#A8A8A8] leading-[1.5] max-w-[300px]">
          {prompt
            ? "Log in to view, refine and export the mockup Lateron generated from your prompt."
            : "Log in to view, refine and export your generated mockup."}
        </p>
        <LoginLink
          onClick={onLogin}
          className="mt-1 bg-[#FFB800] text-[#0A0A0A] border-none px-5 py-[10px] rounded-[10px] font-semibold text-[13px] cursor-pointer inline-flex items-center gap-2 transition-all hover:-translate-y-0.5 group"
        >
          Log in to view results
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-0.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </LoginLink>
      </div>
    </div>
  );
}
