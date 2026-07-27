"use client";
// ChatPanel.tsx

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
import { claimProjectDraft } from "@/features/project/lib/pending-prompt";

interface AttachedImage { file: File; preview: string; id: string; }

export default function ChatPanel({ projectId }: { projectId: string }) {
  const [input, setInput] = useState("");
  const [attachedImages, setAttachedImages] = useState<AttachedImage[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    messages, generationStatus, isGenerating, generateDesign,
    lastCreditError, messagesLoading,
    promptCount, promptLimit, promptsRemaining, isPromptLimitReached,
  } = useCanvasChat();
  const { selectedImageIds } = useCanvasSelection();
  const { images } = useCanvasImages();
  const { canGenerate, plan } = useCredits();

  const progressPct = Math.round((generationStatus.progress ?? 0) * 100);

  const selectedFramePreviews = useMemo(() => {
    return selectedImageIds
      .map((id) => images.find((img) => img.id === id))
      .filter((img): img is NonNullable<typeof img> =>
        !!img && img.status === "done" && !!img.imageUrl
      );
  }, [selectedImageIds, images]);

  useEffect(() => {
    if (scrollRef.current)
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, generationStatus]);

  // Prefill the input with a prompt the user typed on the landing page before
  // logging in (carried across the login round-trip and into this new project).
  // Claim semantics: read-and-clear, so it only prefills once. We prefill rather
  // than auto-generate so the user reviews it before spending a credit.
  useEffect(() => {
    const draft = claimProjectDraft(projectId);
    if (draft) setInput(draft);
  }, [projectId]);

  const handleImageSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newImages: AttachedImage[] = Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .map((file) => ({ file, preview: URL.createObjectURL(file), id: crypto.randomUUID() }));
    setAttachedImages((prev) => [...prev, ...newImages]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  useEffect(() => {
    const el = fileInputRef.current;
    const handler = (e: Event) => handleImageSelect(e as unknown as React.ChangeEvent<HTMLInputElement>);
    el?.addEventListener("change", handler);
    return () => el?.removeEventListener("change", handler);
  }, [handleImageSelect]);

  const removeAttachedImage = useCallback((id: string) => {
    setAttachedImages((prev) => {
      const img = prev.find((i) => i.id === id);
      if (img) URL.revokeObjectURL(img.preview);
      return prev.filter((i) => i.id !== id);
    });
  }, []);

  const clearAttachments = useCallback(() => {
    setAttachedImages((prev) => { prev.forEach((img) => URL.revokeObjectURL(img.preview)); return []; });
  }, []);

  const getSelectedFrameBase64s = useCallback(async (): Promise<string[]> => {
    if (selectedFramePreviews.length === 0) return [];
    const base64s = await Promise.all(
      selectedFramePreviews.map(async (frame) => {
        const url = frame.imageUrl!;
        if (url.startsWith("data:")) return url;
        try {
          const res = await fetch(url);
          const blob = await res.blob();
          return new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
        } catch { return null; }
      })
    );
    return base64s.filter((b): b is string => b !== null);
  }, [selectedFramePreviews]);

  const handleSend = useCallback(async () => {
    if ((!input.trim() && attachedImages.length === 0) || isGenerating) return;
    if (!canGenerate || isPromptLimitReached) return;

    const promptText = input.trim() || "Design based on attached reference";
    setInput("");
    clearAttachments();
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    const [frameBase64s, fileBase64s] = await Promise.all([
      getSelectedFrameBase64s(),
      Promise.all(attachedImages.map((img) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(img.file);
        })
      )),
    ]);

    // On mobile the panel is a drawer over the canvas — close it so the user
    // watches frames appear as they generate.
    setMobileOpen(false);

    await generateDesign(promptText, [...frameBase64s, ...fileBase64s]);
  }, [input, attachedImages, isGenerating, canGenerate, isPromptLimitReached, clearAttachments, getSelectedFrameBase64s, generateDesign]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isGenerating) handleSend();
    }
  }, [isGenerating, handleSend]);

  return (
    <>
      {/* ── Mobile: floating toggle to open the chat drawer ── */}
      {!mobileOpen && (
        <button
          onClick={() => setMobileOpen(true)}
          aria-label="Open chat"
          className="md:hidden fixed bottom-5 left-5 z-40 flex items-center gap-2 px-4 h-12 rounded-full bg-[#FFB800] text-[#0A0A0A] font-semibold text-[13px] shadow-2xl active:scale-95 transition-transform border-none cursor-pointer"
        >
          <MessageSquare className="size-4" />
          Chat
        </button>
      )}

      {/* ── Mobile: overlay ── */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <div
        className={cn(
          "h-full flex flex-col bg-[#09090B] text-[#E4E4E7] antialiased border-r border-[#27272A]",
          // Desktop: static 420px column.
          "md:w-[420px] md:shrink-0 md:translate-x-0 md:static",
          // Mobile: off-canvas drawer, near-full width.
          "max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-50 max-md:w-[88vw] max-md:max-w-[420px]",
          "max-md:transition-transform max-md:duration-300 max-md:ease-out",
          mobileOpen ? "max-md:translate-x-0" : "max-md:-translate-x-full"
        )}
      >
      <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" />

      {/* Mobile close button */}
      <button
        onClick={() => setMobileOpen(false)}
        aria-label="Close chat"
        className="md:hidden absolute top-3 right-3 z-10 p-1.5 rounded-md text-[#A8A8A8] hover:text-[#FAFAFA] hover:bg-[rgba(255,255,255,0.05)] transition-colors bg-transparent border-none cursor-pointer"
      >
        <X className="size-4" />
      </button>

      <ChatHeader isGenerating={isGenerating} progressPct={progressPct} />

      {/* Banners */}
      {lastCreditError && <CreditErrorBanner error={lastCreditError} />}
      {!lastCreditError && plan === "FREE" && !canGenerate && <FreePlanBanner />}
      {isPromptLimitReached && <PromptLimitBanner limit={promptLimit} />}

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-4 min-h-0"
        style={{ scrollbarWidth: "thin", scrollbarColor: "#27272A transparent" }}
      >
        {messagesLoading && (
          <div className="flex items-center justify-center py-8">
            <div className="size-4 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
          </div>
        )}

        {!messagesLoading && messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center gap-4 px-4">
            <img src="/dooodle.avif" alt="" className="w-48 h-48 object-contain opacity-50 select-none" draggable={false} />
            <div className="text-center">
              <p className="text-xs font-medium text-[#FAFAFA]">Start designing</p>
              <p className="text-[11px] text-[#71717A] mt-1.5 leading-relaxed max-w-[240px] mx-auto">
                Try &ldquo;Create a fitness app&rdquo; or &ldquo;Landing page for a gym&rdquo;
              </p>
            </div>
          </div>
        )}

        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}

        {isGenerating && generationStatus.currentStep !== "idle" && (
          <GenerationProgress progressPct={progressPct} />
        )}
      </div>

      <ChatInput
        input={input}
        setInput={setInput}
        attachedImages={attachedImages}
        removeAttachedImage={removeAttachedImage}
        handleSend={handleSend}
        handleKeyDown={handleKeyDown}
        isGenerating={isGenerating}
        canGenerate={canGenerate && !isPromptLimitReached}
        isPromptLimitReached={isPromptLimitReached}
        promptsRemaining={promptsRemaining}
        promptLimit={promptLimit}
        fileInputRef={fileInputRef}
        textareaRef={textareaRef}
        selectedFramePreviews={selectedFramePreviews}
      />
      </div>
    </>
  );
}