"use client";

import React, { memo } from "react";
import { ArrowUp, Layers, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ScreenImage } from "@/features/canvas/types/screens";

interface ChatInputProps {
  input: string;
  setInput: (value: string) => void;
  handleSend: () => void;
  handleStop: () => void;
  handleKeyDown: (event: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  isGenerating: boolean;
  canGenerate: boolean;
  isPromptLimitReached: boolean;
  promptsRemaining: number;
  promptLimit: number;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  selectedFrame: Pick<ScreenImage, "id" | "name"> | null;
}

const ChatInput = memo(function ChatInput({
  input,
  setInput,
  handleSend,
  handleStop,
  handleKeyDown,
  isGenerating,
  canGenerate,
  isPromptLimitReached,
  promptsRemaining,
  promptLimit,
  textareaRef,
  selectedFrame,
}: ChatInputProps) {
  const disabled = isGenerating || !canGenerate || !input.trim() || isPromptLimitReached;
  return (
    <div className="shrink-0 border-t border-[#27272A] bg-[#09090B] p-4 pt-3">
      <div className={cn("rounded-lg border border-[#27272A] bg-[#18181B] transition-colors focus-within:border-[#71717A]/40", isPromptLimitReached && "pointer-events-none opacity-60")}>
        {selectedFrame && (
          <div className="flex items-center gap-2 border-b border-[#27272A]/60 px-3.5 py-2.5 text-[10px] font-mono uppercase tracking-wider text-amber-500">
            <Layers className="size-3" /> Editing {selectedFrame.name}
          </div>
        )}
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            event.target.style.height = "auto";
            event.target.style.height = `${Math.min(event.target.scrollHeight, 120)}px`;
          }}
          onKeyDown={handleKeyDown}
          placeholder={isPromptLimitReached ? "Prompt limit reached — create a new project" : selectedFrame ? "Describe the changes to this design…" : "Describe a web or mobile interface…"}
          rows={1}
          disabled={isGenerating || isPromptLimitReached}
          className="min-h-12 max-h-[120px] w-full resize-none border-0 bg-transparent px-3.5 pb-2 pt-3.5 text-xs leading-normal text-[#E4E4E7] outline-none placeholder:text-[#71717A] disabled:opacity-40"
        />
        <div className="flex items-center justify-end border-t border-[#27272A]/60 px-3 pb-3 pt-2.5">
          <div className="flex items-center gap-2">
            {!isPromptLimitReached && <span className="text-[10px] font-mono text-[#52525B]">{promptsRemaining}/{promptLimit}</span>}
           
            {isGenerating ? (
              <button type="button" onClick={handleStop} aria-label="Stop generation" className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold font-mono uppercase tracking-wider text-red-300 hover:bg-red-500/20">
                Stop
                <Square className="size-3 fill-current" />
              </button>
            ) : (
              <button type="button" onClick={handleSend} disabled={disabled} className={cn("inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold font-mono uppercase tracking-wider", disabled ? "pointer-events-none border border-[#27272A] bg-[#27272A]/40 text-[#71717A]" : "cursor-pointer bg-amber-500 text-[#09090B] hover:bg-amber-400")}>
                {selectedFrame ? "Update" : "Generate"}
                <ArrowUp className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

export default ChatInput;
