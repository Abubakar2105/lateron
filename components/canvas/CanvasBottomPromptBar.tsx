"use client";

import React, { useState } from "react";
import { Sparkles, Layers, Square } from "lucide-react";

import { useCanvas } from "@/context/canvas-context";
import { useGenerationById } from "@/features/use-project-id";

import { parseThemeColors } from "@/lib/themes";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import ThemeSelector from "./theme-selector";

interface CanvasBottomPromptBarProps {
  projectId: string;
}

const CanvasBottomPromptBar = ({
  projectId,
}: CanvasBottomPromptBarProps) => {
  const [promptText, setPromptText] = useState("");
  const [isFocused, setIsFocused] = useState(false);

  const { selectedFrame, theme, addUserPrompt, abortGeneration, isGenerating } = useCanvas();
  const { mutate, isPending } = useGenerationById(projectId);

  const colors = parseThemeColors(theme?.style || "");

  const handleGenerate = () => {
    if (!promptText.trim()) return;

    // Add user prompt to activity log BEFORE mutating
    addUserPrompt(promptText);

    mutate(promptText);
    setPromptText("");
  };

  const handleStop = () => {
    abortGeneration();
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (isGenerating) {
        handleStop();
      } else {
        handleGenerate();
      }
    }
  };

  const showStop = isPending || isGenerating;

  return (
    <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 antialiased">
      <div
        className={cn(
          "w-125 max-w-[95vw]",
          "rounded-[20px]",
          "border transition-all duration-200",
          "bg-zinc-900/90 backdrop-blur-xl",
          "shadow-[0_20px_40px_rgba(0,0,0,0.5)]",
          "font-sans flex flex-col overflow-hidden",
          isFocused ? "border-zinc-600/80 shadow-[0_0_0_1px_rgba(255,255,255,0.05),0_20px_40px_rgba(0,0,0,0.5)]" : "border-zinc-800/80"
        )}
      >
        {/* Compact Dynamic Context Header */}
        <div
          className={cn(
            "transition-all duration-200 ease-in-out overflow-hidden flex items-center px-4 bg-zinc-950/40 border-b border-zinc-800/50",
            selectedFrame ? "h-9 opacity-100" : "h-0 opacity-0 pointer-events-none border-b-0"
          )}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Layers className="size-3.5 text-zinc-500 shrink-0" />
            <span className="text-[11px] font-medium text-zinc-400">Editing Frame:</span>
            <span className="truncate text-[11px] font-medium text-zinc-200 bg-zinc-800 px-2 py-0.5 rounded border border-zinc-700/30">
              {selectedFrame?.title}
            </span>
          </div>
        </div>

        {/* Integrated Clean Input & Action Area */}
        <div className="flex items-end gap-3 p-3">
          {/* Textarea Field Container */}
          <div className="flex-1 min-w-0 py-0.5 ">
            <Textarea
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder={
                selectedFrame
                  ? "Describe your modifications..."
                  : "What would you like to design?"
              }
              disabled={showStop}
              className="
                min-h-[28px]
                max-h-30
                resize-none
                border-0
                bg-transparent
                shadow-none
                text-[15px]
                leading-relaxed
                text-zinc-100
                placeholder:text-zinc-500
                focus-visible:ring-0
                focus-visible:ring-offset-0
                pl-2
                pr-0
                py-0.5
                disabled:opacity-50
              "
            />
          </div>

          {/* Inline Control Toolbar */}
          <div className="flex items-center gap-1.5 shrink-0 pb-0.5">
            {/* Theme Trigger */}
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  title={`Theme: ${theme?.name || "Default"}`}
                  className="
                    group
                    relative
                    flex
                    h-8
                    w-8
                    items-center
                    justify-center
                    rounded-full
                    border
                    border-zinc-800
                    bg-zinc-900/50
                    transition-all
                    hover:border-zinc-700
                    hover:bg-zinc-950
                    active:scale-95
                  "
                >
                  <div
                    className="h-3.5 w-3.5 rounded-full transition-transform group-hover:scale-110 shadow-sm"
                    style={{
                      background: `linear-gradient(
                        135deg,
                        ${colors.primary || "#3b82f6"},
                        ${colors.accent || "#ec4899"}
                      )`,
                    }}
                  />
                </button>
              </PopoverTrigger>

              <PopoverContent
                align="end"
                sideOffset={12}
                className="w-70 p-2 bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl"
              >
                <ThemeSelector />
              </PopoverContent>
            </Popover>

            {/* Stop Button when generating */}
            {showStop ? (
              <Button
                size="icon"
                onClick={handleStop}
                className="h-8 w-8 rounded-full bg-red-500 hover:bg-red-600 text-white shadow-sm shrink-0 transition-all animate-pulse"
                title="Stop generation"
              >
                <Square className="size-3 fill-current" />
              </Button>
            ) : (
              /* Action Submit Button */
              <Button
                size="icon"
                onClick={handleGenerate}
                disabled={!promptText.trim()}
                className={cn(
                  "h-8 w-8 rounded-full transition-all duration-200 text-zinc-950 shadow-sm shrink-0",
                  promptText.trim()
                    ? "bg-zinc-100 hover:bg-zinc-200 scale-100"
                    : "bg-zinc-800 text-zinc-500 disabled:opacity-100 disabled:pointer-events-none"
                )}
              >
                <Sparkles className="size-3.5 fill-current" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CanvasBottomPromptBar;