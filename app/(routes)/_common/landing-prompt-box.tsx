"use client";

/**
 * Landing hero prompt box (logged-out).
 *
 * A visitor types a prompt and hits Design. We stash the prompt (so it survives
 * the Kinde login round-trip and becomes their first project), show a brief
 * loader on the button, then send them straight to sign in. No fake "generating"
 * animation and no blurred locked preview — the click goes to real auth.
 *
 * The prompt survives login via localStorage (setPendingPrompt) and is claimed
 * on the dashboard. See features/project/lib/pending-prompt.ts and the
 * dashboard claim handler. Post-login redirect (/api/auth/success → /dashboard)
 * is configured in Kinde; this component only needs to reach /api/auth/login.
 */

import { useState } from "react";
import { setPendingPrompt } from "@/features/project/lib/pending-prompt";
import { trackEvent } from "@/lib/umami";

export default function LandingPromptBox() {
  const [prompt, setPrompt] = useState("");
  const [redirecting, setRedirecting] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const trimmed = prompt.trim();

  const handleChange = (value: string) => {
    setPrompt(value);
    if (!engaged && value.trim().length > 0) {
      setEngaged(true);
      trackEvent("hero-prompt-focus");
    }
  };

  const handleDesign = () => {
    if (redirecting) return;
    trackEvent("hero-generate-click", {
      hasPrompt: trimmed.length > 0,
      promptLength: trimmed.length,
    });
    // Stash the prompt so it becomes the user's first project after login.
    if (trimmed) setPendingPrompt(trimmed);
    setRedirecting(true);
    // Straight to sign in — the loader shows until the navigation takes over.
    window.location.assign("/api/auth/login");
  };

  return (
    <div className="relative bg-[#000000] border border-[#FFB800] rounded-[20px] p-3.5 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7)]">
      <textarea
        autoFocus
        value={prompt}
        onChange={(e) => handleChange(e.target.value)}
        maxLength={2000}
        disabled={redirecting}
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
          onClick={handleDesign}
          disabled={redirecting}
          className="bg-[#FFB800] text-[#0A0A0A] border-none px-[18px] py-[9px] rounded-[10px] font-semibold text-[13px] cursor-pointer inline-flex items-center gap-2 transition-all hover:-translate-y-0.5 group disabled:cursor-wait disabled:opacity-90 disabled:hover:translate-y-0"
        >
          {redirecting ? (
            <>
              Opening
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
    </div>
  );
}
