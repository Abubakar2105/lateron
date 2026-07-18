"use client";
// ChatInput.tsx

import React, { memo } from "react";
import { cn } from "@/lib/utils";
import { Paperclip, ArrowUp, X, Layers } from "lucide-react";
import { ScreenImage } from "@/features/canvas/types/screens";

interface AttachedImage { file: File; preview: string; id: string; }

interface ChatInputProps {
  input: string;
  setInput: (val: string) => void;
  attachedImages: AttachedImage[];
  removeAttachedImage: (id: string) => void;
  handleSend: () => void;
  handleKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  isGenerating: boolean;
  canGenerate: boolean;
  isPromptLimitReached: boolean;
  promptsRemaining: number;
  promptLimit: number;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  selectedFramePreviews: Pick<ScreenImage, "id" | "name" | "imageUrl">[];
}

const ChatInput = memo(function ChatInput({
  input, setInput, attachedImages, removeAttachedImage,
  handleSend, handleKeyDown, isGenerating, canGenerate,
  isPromptLimitReached, promptsRemaining, promptLimit,
  fileInputRef, textareaRef, selectedFramePreviews,
}: ChatInputProps) {
  const hasContent = input.trim().length > 0 || attachedImages.length > 0;
  const isDisabled = isGenerating || !canGenerate || !hasContent || isPromptLimitReached;

  const buttonLabel = isGenerating ? "Building"
    : isPromptLimitReached ? "Limit reached"
    : !canGenerate ? "Upgrade"
    : "Generate";

  // Prompt counter color
  const counterColor = promptsRemaining <= 2
    ? "text-red-400"
    : promptsRemaining <= 5
    ? "text-amber-400"
    : "text-[#52525B]";

  return (
    <div className="shrink-0 p-4 pt-3 border-t border-[#27272A] bg-[#09090B]">
      <div className={cn(
        "rounded-lg border bg-[#18181B] focus-within:border-[#71717A]/40 transition-all",
        isPromptLimitReached ? "border-[#27272A] opacity-60 pointer-events-none" : "border-[#27272A]"
      )}>

        {/* Canvas frame reference strip */}
        {selectedFramePreviews.length > 0 && !isPromptLimitReached && (
          <div className="px-3 pt-3">
            <div className="flex items-center gap-1.5 mb-2">
              <Layers className="size-3 text-amber-500" />
              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-500 font-semibold">
                {selectedFramePreviews.length} frame{selectedFramePreviews.length > 1 ? "s" : ""} as reference
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedFramePreviews.map((frame) => (
                <div key={frame.id} className="relative group w-16 h-12 rounded border border-amber-500/30 bg-[#09090B] overflow-hidden ring-1 ring-amber-500/20" title={frame.name}>
                  {frame.imageUrl && <img src={frame.imageUrl} alt={frame.name} className="w-full h-full object-cover" />}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-1">
                    <span className="text-[9px] text-white text-center leading-tight line-clamp-2">{frame.name}</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-[#71717A] mt-2">Deselect frames on canvas to remove references</p>
          </div>
        )}

        {/* Attached file previews */}
        {attachedImages.length > 0 && !isPromptLimitReached && (
          <div className="px-3 pt-3 flex flex-wrap gap-2">
            {attachedImages.map((img) => (
              <div key={img.id} className="relative group w-14 h-14 rounded border border-[#27272A] bg-[#09090B] overflow-hidden">
                <img src={img.preview} alt="" className="w-full h-full object-cover" />
                <button type="button" onClick={() => removeAttachedImage(img.id)}
                  className="absolute top-0.5 right-0.5 p-0.5 rounded bg-black/80 text-[#E4E4E7] hover:text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                  <X className="size-2.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            const t = e.target;
            t.style.height = "auto";
            t.style.height = Math.min(t.scrollHeight, 120) + "px";
          }}
          onKeyDown={handleKeyDown}
          placeholder={
            isPromptLimitReached
              ? "Prompt limit reached — create a new project"
              : selectedFramePreviews.length > 0
              ? "Describe changes to the selected frames…"
              : "Create a fitness app, gym landing page…"
          }
          rows={1}
          disabled={isGenerating || isPromptLimitReached}
          className="w-full min-h-[44px] max-h-[120px] resize-none bg-transparent border-0 outline-none text-xs leading-normal text-[#E4E4E7] placeholder-[#71717A] px-3.5 pb-2 pt-3.5 disabled:opacity-40"
        />

        {/* Footer */}
        <div className="flex items-center justify-between px-3 pb-3 pt-2.5 border-t border-[#27272A]/60">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isGenerating || isPromptLimitReached}
              className="p-2 rounded text-[#71717A] hover:text-[#A1A1AA] hover:bg-[#27272A]/50 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              title="Attach reference image"
            >
              <Paperclip className="size-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Prompt counter */}
            {!isPromptLimitReached && (
              <span className={cn("text-[10px] font-mono tabular-nums", counterColor)}>
                {promptsRemaining}/{promptLimit}
              </span>
            )}

            {/* Credit cost hint */}
            {canGenerate && !isGenerating && !isPromptLimitReached && (
              <span className="text-[10px] text-[#52525B] font-mono">
                {selectedFramePreviews.length > 0 ? "0.5" : "1"} cr
              </span>
            )}

            <button
              type="button"
              onClick={handleSend}
              disabled={isDisabled}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium font-mono uppercase tracking-wider transition-all active:scale-[0.99]",
                isDisabled
                  ? "bg-[#27272A]/40 text-[#71717A] border border-[#27272A] pointer-events-none"
                  : "bg-amber-500 text-[#09090B] hover:bg-amber-400 font-semibold cursor-pointer"
              )}
            >
              {buttonLabel}
              <ArrowUp className="size-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

export default ChatInput;