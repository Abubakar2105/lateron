"use client";

import { useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/umami";

export const PAYMENT_PROMPT =
  "Design a premium payment app landing page for a modern digital wallet. Show a bold hero with a floating credit card, instant transfers, spending insights, secure payments, transparent pricing, and a strong Get started CTA. Use a deep charcoal interface with warm orange accents, crisp typography, subtle depth, and a polished fintech feel.";

type IslandState = "idle" | "loading" | "generating" | "complete";

export default function MobileDynamicIsland() {
  const [visible, setVisible] = useState(false);
  const [state, setState] = useState<IslandState>("idle");
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const updateVisibility = () => setVisible(window.scrollY > 120);
    const handleGenerationStart = () => setState("generating");
    const handleGenerationComplete = () => setState("complete");

    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    window.addEventListener("lateron:generation-start", handleGenerationStart);
    window.addEventListener("lateron:generation-complete", handleGenerationComplete);

    return () => {
      window.removeEventListener("scroll", updateVisibility);
      window.removeEventListener("lateron:generation-start", handleGenerationStart);
      window.removeEventListener("lateron:generation-complete", handleGenerationComplete);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const handleClick = () => {
    if (state === "loading" || state === "generating") return;
    trackEvent("dynamic-island-click", { state });
    if (state === "complete") {
      document.querySelector("#prompt")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setState("loading");
    timeoutRef.current = setTimeout(() => {
      window.dispatchEvent(new CustomEvent("lateron:payment-prompt", { detail: PAYMENT_PROMPT }));
      setState("idle");
    }, 650);
  };

  const generating = state === "generating";
  const loading = state === "loading";

  return (
    <div
      className={`fixed inset-x-0 top-4 z-[60] flex justify-center px-4 transition-all duration-500 md:hidden ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-4 opacity-0"
      }`}
    >
      <button
        type="button"
        onClick={handleClick}
        disabled={loading || generating}
        className={`group relative flex h-10 items-center overflow-hidden rounded-full border bg-black px-4 text-[#FAFAFA] shadow-[0_10px_35px_rgba(0,0,0,0.5)] transition-[width,border-color,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] ${
          generating ? "w-[196px] border-[#FFB800]/50" : "w-[184px] border-white/[0.12]"
        }`}
      >
        <span
          className={`mr-2 h-2 w-2 shrink-0 rounded-full shadow-[0_0_10px_rgba(255,184,0,0.75)] ${
            generating || loading ? "animate-pulse bg-[#FFB800]" : state === "complete" ? "bg-emerald-400" : "bg-[#FFB800]"
          }`}
        />
        <span className="flex-1 text-left font-sans text-[11px] font-medium tracking-[-0.01em] text-[#E0E0E0]">
          {generating
            ? "Generating payment app…"
            : loading
              ? "Loading prompt…"
              : state === "complete"
                ? "Payment design is ready"
                : "Try generating a payment app"}
        </span>
        {!generating && !loading && (
          <span className="ml-2 text-[14px] text-[#FFB800] transition-transform duration-300 group-hover:translate-x-0.5">→</span>
        )}
        {(generating || loading) && (
          <span
            className={`absolute inset-x-0 bottom-0 h-[2px] origin-left bg-[#FFB800] ${
              generating ? "animate-[loading_7s_linear_forwards]" : "animate-[loading_650ms_linear_forwards]"
            }`}
          />
        )}
      </button>
    </div>
  );
}
