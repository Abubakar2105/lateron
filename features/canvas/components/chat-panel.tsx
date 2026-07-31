"use client";

import Image from "next/image";
import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { MessageSquare, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCanvasImages, useCanvasChat, useCanvasSelection } from "@/features/canvas/context/canvas-context";
import { useCredits } from "@/features/credits/api/use-credits";
import ChatHeader from "./ChatHeader";
import MessageBubble from "./MessageBubble";
import GenerationProgress from "./GenerationProgress";
import ChatInput from "./ChatInput";
import CreditErrorBanner from "./CreditErrorBanner";
import PromptLimitBanner from "./promptLimitBanner";
import FreePlanBanner from "./FreePlanBanner";
import ServiceStatusBanner from "./ServiceStatusBanner";
import { claimProjectDraft } from "@/features/project/lib/pending-prompt";

export default function ChatPanel({ projectId }: { projectId: string }) {
  const [input, setInput] = useState(() => claimProjectDraft(projectId) ?? "");
  const [mobileOpen, setMobileOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const {
    messages, generationStatus, isGenerating, generateDesign, stopDesignGeneration,
    lastCreditError, messagesLoading, promptLimit, promptsRemaining,
    isPromptLimitReached, generationFailure,
  } = useCanvasChat();
  const { selectedImageIds } = useCanvasSelection();
  const { images } = useCanvasImages();
  const { canGenerate, plan } = useCredits();
  const progressPct = Math.round((generationStatus.progress ?? 0) * 100);
  const selectedFrame = useMemo(() => {
    if (selectedImageIds.length !== 1) return null;
    return images.find((frame) => frame.id === selectedImageIds[0] && frame.status === "done") ?? null;
  }, [selectedImageIds, images]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, generationStatus]);

  const handleSend = useCallback(async () => {
    const prompt = input.trim();
    if (!prompt || isGenerating || !canGenerate || isPromptLimitReached) return;
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    setMobileOpen(false);
    await generateDesign(prompt, selectedFrame?.id);
  }, [input, isGenerating, canGenerate, isPromptLimitReached, generateDesign, selectedFrame]);

  const handleKeyDown = useCallback((event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (!isGenerating) handleSend();
    }
  }, [isGenerating, handleSend]);

  return (
    <>
      {!mobileOpen && (
        <button onClick={() => setMobileOpen(true)} aria-label="Open chat" className="fixed bottom-5 left-5 z-40 flex h-12 items-center gap-2 rounded-full bg-[#FFB800] px-4 text-[13px] font-semibold text-[#0A0A0A] shadow-2xl active:scale-95 md:hidden">
          <MessageSquare className="size-4" /> Chat
        </button>
      )}
      {mobileOpen && <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden" onClick={() => setMobileOpen(false)} aria-hidden="true" />}
      <div className={cn(
        "flex h-full flex-col border-r border-[#27272A] bg-[#09090B] text-[#E4E4E7] antialiased md:static md:w-[420px] md:shrink-0 md:translate-x-0",
        "max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-50 max-md:w-[88vw] max-md:max-w-[420px] max-md:transition-transform",
        mobileOpen ? "max-md:translate-x-0" : "max-md:-translate-x-full"
      )}>
        <button onClick={() => setMobileOpen(false)} aria-label="Close chat" className="absolute right-3 top-3 z-10 rounded-md p-1.5 text-[#A8A8A8] hover:bg-white/5 hover:text-[#FAFAFA] md:hidden"><X className="size-4" /></button>
        <ChatHeader isGenerating={isGenerating} progressPct={progressPct} />
        {lastCreditError && <CreditErrorBanner error={lastCreditError} />}
        {!lastCreditError && generationFailure && <ServiceStatusBanner isFreePlan={plan === "FREE"} />}
        {!lastCreditError && !generationFailure && plan === "FREE" && !canGenerate && <FreePlanBanner />}
        {isPromptLimitReached && <PromptLimitBanner limit={promptLimit} />}
        <div ref={scrollRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {messagesLoading && <div className="flex justify-center py-8"><div className="size-4 animate-spin rounded-full border-2 border-amber-500/30 border-t-amber-500" /></div>}
          {!messagesLoading && messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center px-4 text-center">
              <div className="relative mb-4 size-16 overflow-hidden rounded-xl ">
                <Image src="/brand.webp" alt="Lateron" fill sizes="64px" className="object-cover" />
              </div>
              <p className="text-xs font-medium text-[#FAFAFA]">Build a real interface</p>
              <p className="mt-1.5 max-w-[260px] text-[11px] leading-relaxed text-[#71717A]">Describe a web dashboard, landing page, or mobile app. Select one finished frame to edit its code.</p>
            </div>
          )}
          {messages.map((message) => <MessageBubble key={message.id} message={message} />)}
          {isGenerating && generationStatus.currentStep !== "idle" && <GenerationProgress progressPct={progressPct} />}
        </div>
        <ChatInput input={input} setInput={setInput} handleSend={handleSend} handleStop={stopDesignGeneration} handleKeyDown={handleKeyDown} isGenerating={isGenerating} canGenerate={canGenerate && !isPromptLimitReached} isPromptLimitReached={isPromptLimitReached} promptsRemaining={promptsRemaining} promptLimit={promptLimit} textareaRef={textareaRef} selectedFrame={selectedFrame} />
      </div>
    </>
  );
}
