"use client";

import React, { memo } from "react";
import { useCanvasMeta } from "@/features/canvas/context/canvas-context";
import WorkspaceMenu from "./WorkspaceMenu";

interface ChatHeaderProps {
  // projectName removed — read from context
  isGenerating: boolean;
  progressPct: number;
}

// memo: only re-renders when isGenerating or progressPct changes
const ChatHeader = memo(function ChatHeader({
  isGenerating,
  progressPct,
}: ChatHeaderProps) {
  // Pull projectName directly from context — no prop drilling needed
  const { projectName } = useCanvasMeta();

  return (
    <div className="px-5 py-4 shrink-0 bg-[#020202] border-b border-[#2A2A2A] flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <div className="size-8 rounded-lg bg-[#000000] border border-[#2A2A2A] grid place-items-center shrink-0 overflow-hidden">
          <img
            src="/dooodle.avif"
            alt=""
            className="size-5 object-contain select-none opacity-70"
            draggable={false}
          />
        </div>
        {/* WorkspaceMenu reads projectName from context too */}
        <WorkspaceMenu projectName={projectName} />
      </div>

      {isGenerating && (
        <div className="shrink-0 flex items-center gap-2 px-2.5 py-1 rounded-xl border border-[rgba(255,184,0,0.2)] bg-[rgba(255,184,0,0.08)] text-[#FFB800] font-medium font-mono uppercase text-[10px] tracking-[0.1em]">
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FFB800] opacity-60" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#FFB800]" />
          </span>
          <span>
            {progressPct > 0 ? `Building ${progressPct}%` : "Running"}
          </span>
        </div>
      )}
    </div>
  );
});

export default ChatHeader;