"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { setPendingPrompt } from "@/features/project/lib/pending-prompt";
import { trackEvent } from "@/lib/umami";

export default function LandingPromptBox() {
  const [prompt, setPrompt] = useState("");
  const [redirecting, setRedirecting] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [generation, setGeneration] = useState<"idle" | "ready" | "generating" | "complete">("idle");
  const [ctaReadyPulse, setCtaReadyPulse] = useState(false);
  const reduceMotion = useReducedMotion();
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const generationRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trimmed = prompt.trim();

  useEffect(() => {
    const handlePaymentPrompt = (event: Event) => {
      const nextPrompt = (event as CustomEvent<string>).detail;
      setEngaged(true);
      setGeneration("ready");
      promptRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });

      window.setTimeout(() => {
        setPrompt(nextPrompt);
        promptRef.current?.focus({ preventScroll: true });
      }, 450);
    };

    window.addEventListener("lateron:payment-prompt", handlePaymentPrompt);
    return () => {
      window.removeEventListener("lateron:payment-prompt", handlePaymentPrompt);
      if (generationRef.current) clearTimeout(generationRef.current);
    };
  }, []);

  useEffect(() => {
    if (!ctaReadyPulse) return;
    const timeout = window.setTimeout(() => setCtaReadyPulse(false), 450);
    return () => window.clearTimeout(timeout);
  }, [ctaReadyPulse]);

  const handleChange = (value: string) => {
    const wasEmpty = !trimmed;
    setPrompt(value);
    if (generation !== "idle") setGeneration("idle");
    if (wasEmpty && value.trim().length > 0) {
      setCtaReadyPulse(true);
    }
    if (!engaged && value.trim().length > 0) {
      setEngaged(true);
      trackEvent("hero-prompt-focus");
    }
  };

  const handleDesign = () => {
    if (redirecting || generation === "generating") return;
    trackEvent("hero-generate-click", {
      hasPrompt: trimmed.length > 0,
      promptLength: trimmed.length,
    });

    if (generation === "ready") {
      setPendingPrompt(trimmed);
      setGeneration("generating");
      window.dispatchEvent(new Event("lateron:generation-start"));
      generationRef.current = setTimeout(() => {
        setPrompt("");
        setGeneration("complete");
        window.dispatchEvent(new Event("lateron:generation-complete"));
      }, 7000);
      return;
    }

    if (trimmed) setPendingPrompt(trimmed);
    setRedirecting(true);
    // Navigate to the dedicated sign-up page. The stashed prompt is claimed on
    // the dashboard after auth (see dashboard/projects page) to create the
    // project.
    window.location.assign("/sign-up");
  };

  return (
    <div className="w-full">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="relative rounded-[20px] border border-[#FFB800] bg-[#000000] p-3.5 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7)]"
      >
        <textarea
          ref={promptRef}
          autoFocus
          value={prompt}
          onChange={(event) => handleChange(event.target.value)}
          maxLength={2000}
          disabled={redirecting || generation === "generating"}
          aria-label="Describe the interface you want to create"
          aria-describedby="landing-prompt-status"
          className="min-h-20 w-full resize-none border-none bg-transparent px-2 py-1.5 font-sans text-[15px] leading-[1.5] text-[#FAFAFA] outline-none placeholder:text-[#5C5C5C] transition-opacity duration-200 focus-visible:ring-2 focus-visible:ring-[#FFB800]/50 disabled:opacity-60"
          placeholder="Describe the interface you want to create…"
        />

        <div className="flex items-center justify-between border-t border-[#2A2A2A] pt-3">
          <div className="flex gap-1">
            {[
              <svg key="ref" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>,
              <svg key="frame" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>,
            ].map((icon, index) => (
              <button
                key={index}
                type="button"
                aria-label={index === 0 ? "Attach reference" : "Frame options"}
                className={`grid h-8 w-8 place-items-center rounded-lg border-none transition-all ${index === 0 ? "bg-[rgba(255,45,135,0.12)] text-[#FFB800]" : "bg-transparent text-[#5C5C5C] hover:bg-[#1C1C1C] hover:text-[#FAFAFA]"}`}
              >
                {icon}
              </button>
            ))}
          </div>

          <motion.button
            type="button"
            onClick={handleDesign}
            disabled={redirecting || generation === "generating" || !trimmed}
            aria-describedby="landing-prompt-status"
            whileHover={reduceMotion ? undefined : { y: -2, scale: 1.015 }}
            whileTap={reduceMotion ? undefined : { y: 1, scale: 0.985 }}
            animate={ctaReadyPulse && !reduceMotion ? { boxShadow: ["0 0 0 0 rgba(255,184,0,0)", "0 0 0 6px rgba(255,184,0,0.14)", "0 8px 24px -8px rgba(255,184,0,0.35)"] } : undefined}
            transition={{ duration: 0.42, ease: "easeOut" }}
            className="group inline-flex min-w-[96px] items-center justify-center gap-2 rounded-[10px] border-none bg-[#FFB800] px-[18px] py-[9px] text-[13px] font-semibold text-[#0A0A0A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB800] focus-visible:ring-offset-2 focus-visible:ring-offset-[#000000] disabled:cursor-wait disabled:opacity-70"
          >
            {generation === "generating" || redirecting ? (
              <>
                {redirecting ? "Opening" : "Generating"}
                <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
              </>
            ) : (
              <>
                {generation === "ready" ? "Generate" : "Design"}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-0.5 group-hover:-rotate-45"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </>
            )}
          </motion.button>
        </div>
      </motion.div>

      <div id="landing-prompt-status" className="sr-only" aria-live="polite" aria-atomic="true">
        {redirecting ? "Opening sign up" : generation === "generating" ? "Generating your preview" : generation === "complete" ? "Generated preview ready" : ""}
      </div>

      <AnimatePresence initial={false} mode="wait">
        {generation === "generating" && (
          <motion.div
            key="generating"
            initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="relative z-10 mt-3 overflow-hidden rounded-2xl border border-[#2A2A2A] bg-[#080808] p-3 text-left shadow-[0_16px_40px_rgba(0,0,0,0.35)]"
          >
          <div className="animate-pulse space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-2.5 w-32 rounded-full bg-[#2A2A2A]" />
              <div className="h-2 w-2 rounded-full bg-[#FFB800] shadow-[0_0_10px_rgba(255,184,0,0.7)]" />
            </div>
            <div className="aspect-[2/3] max-h-[360px] w-full overflow-hidden rounded-xl border border-white/[0.06] bg-[#101010] p-4">
              <div className="h-3 w-2/5 rounded-full bg-[#2A2A2A]" />
              <div className="mt-5 h-8 w-4/5 rounded-lg bg-[#242424]" />
              <div className="mt-2 h-3 w-3/5 rounded-full bg-[#1D1D1D]" />
              <div className="mx-auto mt-8 h-32 w-3/5 rotate-[-8deg] rounded-2xl bg-gradient-to-br from-[#2A2A2A] to-[#181818]" />
              <div className="mt-8 grid grid-cols-3 gap-2">
                <div className="h-12 rounded-lg bg-[#1D1D1D]" />
                <div className="h-12 rounded-lg bg-[#1D1D1D]" />
                <div className="h-12 rounded-lg bg-[#1D1D1D]" />
              </div>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-[#1B1B1B]">
              <div className="h-full w-full origin-left animate-[loading_7s_ease-in-out_forwards] rounded-full bg-[#FFB800]" />
            </div>
          </div>
        </motion.div>
        )}

        {generation === "complete" && (
          <motion.div
            key="complete"
            initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 mt-3 overflow-hidden rounded-2xl border border-[#2A2A2A] bg-[#080808] text-left shadow-[0_16px_40px_rgba(0,0,0,0.35)]"
          >
          <div className="flex items-center justify-between border-b border-[#2A2A2A] px-3 py-2.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#FFB800]">Generated preview</span>
            <span className="text-[10px] text-[#777]">Ready to continue</span>
          </div>
          <div className="relative z-10 w-full overflow-hidden bg-[#111]">
            <Image src="/bb.webp" alt="Generated payment app landing page with a credit card hero" width={1024} height={1536} sizes="(max-width: 640px) calc(100vw - 40px), 600px" priority className="relative z-10 h-auto max-h-[520px] w-full object-contain object-top" />
          </div>
          <button
            type="button"
            onClick={() => {
              trackEvent("generated-preview-design-own-click", { preview: "payment-app" });
              handleDesign();
            }}
            className="m-3 block w-[calc(100%-1.5rem)] rounded-xl bg-[#FFB800] px-4 py-3 text-center text-[12px] font-semibold text-[#0A0A0A] transition-all hover:-translate-y-0.5 hover:shadow-[0_10px_26px_-8px_rgba(255,184,0,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB800] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080808] active:translate-y-px active:scale-[0.99]"
          >
            Design your own
          </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
