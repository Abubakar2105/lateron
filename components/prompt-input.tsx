"use client";

import React, { useRef, useState } from "react";
import { Spinner } from "./ui/spinner";
import { CornerDownLeftIcon, Wand2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface PropsType {
  promptText: string;
  setPromptText: (value: string) => void;
  isLoading?: boolean;
  className?: string;
  hideSubmitBtn?: boolean;
  onSubmit?: (text: string) => void;
}

const PromptInput = ({
  promptText,
  setPromptText,
  isLoading = false,
  className,
  onSubmit,
  hideSubmitBtn = false
}: PropsType) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFocused, setIsFocused] = useState(false);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (promptText.trim() && !isLoading) {
        onSubmit?.(promptText);
      }
    }
  };

  const handleSubmit = () => {
    if (promptText.trim() && !isLoading) {
      onSubmit?.(promptText);
    }
  };

  return (
    <div ref={containerRef} className="w-full">
      <div
        className={cn(
          "rounded-xl border bg-[#141414] transition-all duration-300",
          isFocused
            ? "border-[#404040] shadow-[0_0_0_1px_rgba(64,64,64,0.2)]"
            : "border-[#262626]",
          className
        )}
      >
        {/* Textarea */}
        <div className="p-4 pb-2">
          <textarea
            className="text-sm w-full bg-transparent border-0 focus:ring-0 focus-visible:outline-hidden resize-none placeholder:text-[#525252] text-[#d4d4d4] min-h-[5rem] leading-relaxed"
            placeholder="Describe your app idea..."
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
          />
        </div>

        {/* Bottom Bar */}
        <div className="flex items-center justify-end px-3 pb-3 pt-1">
          {!hideSubmitBtn && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#404040] font-mono tabular-nums">
                {promptText.length > 0 && `${promptText.length}`}
              </span>
              <button
                className={cn(
                  "inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-xs transition-all",
                  promptText?.trim() && !isLoading
                    ? "bg-[#d4d4d4] text-[#0a0a0a] hover:bg-[#e5e5e5] active:scale-[0.97]"
                    : "bg-[#1a1a1a] text-[#525252] cursor-not-allowed"
                )}
                disabled={!promptText?.trim() || isLoading}
                onClick={handleSubmit}
              >
                {isLoading ? (
                  <Spinner className="h-3.5 w-3.5" />
                ) : (
                  <>
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>Generate</span>
                    <div className="flex items-center gap-0.5 ml-1 opacity-40">
                      <CornerDownLeftIcon className="h-3 w-3" />
                    </div>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PromptInput;