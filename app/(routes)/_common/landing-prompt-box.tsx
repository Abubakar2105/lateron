"use client";

/**
 * Landing hero prompt box (logged-out).
 *
 * A visitor can type a prompt here before signing up. On Generate we stash the
 * prompt (survives the Kinde login round-trip via localStorage) and send them
 * through the login flow, returning to /dashboard/projects — where the pending
 * prompt is claimed to create their first project. See features/project/lib/
 * pending-prompt.ts and the dashboard claim handler.
 */

import { useRef, useState } from "react";
import { LoginLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { setPendingPrompt } from "@/features/project/lib/pending-prompt";
import { trackEvent } from "@/lib/umami";

export default function LandingPromptBox() {
  const [prompt, setPrompt] = useState("");
  const trimmed = prompt.trim();
  // Fire "started typing" only once per visit, not on every keystroke.
  const engagedRef = useRef(false);

  // The hero prompt box is the primary CTA. Track two moments the declarative
  // data-umami-event can't: first engagement (did they even try?) and the
  // Generate click with whether a prompt was actually written — an empty-prompt
  // Generate is a very different signal from an intent-rich one.
  const handleChange = (value: string) => {
    setPrompt(value);
    if (!engagedRef.current && value.trim().length > 0) {
      engagedRef.current = true;
      trackEvent("hero-prompt-focus");
    }
  };

  // Persist before the login navigation fires. LoginLink performs a full
  // redirect to Kinde, so we must stash synchronously in the click handler.
  const stash = () => {
    trackEvent("hero-generate-click", {
      hasPrompt: trimmed.length > 0,
      promptLength: trimmed.length,
    });
    if (trimmed) setPendingPrompt(trimmed);
  };

  return (
    <div className="relative bg-[#000000] border border-[#FFB800] rounded-[20px] p-3.5">
      <textarea
        autoFocus
        value={prompt}
        onChange={(e) => handleChange(e.target.value)}
        maxLength={2000}
        className="w-full bg-transparent border-none text-[#FAFAFA] font-sans text-[15px] leading-[1.5] resize-none px-2 py-1.5 min-h-20 outline-none placeholder:text-[#5C5C5C]"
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
        <LoginLink
        
          onClick={stash}
          className="bg-[#FFB800] text-[#0A0A0A] border-none px-[18px] py-[9px] rounded-[10px] font-semibold text-[13px] cursor-pointer inline-flex items-center gap-2 transition-all hover:-translate-y-0.5 group"
        >
          Generate
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-0.5 group-hover:-rotate-45"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </LoginLink>
      </div>
    </div>
  );
}
