"use client";

import Image from "next/image";
import React, { memo } from "react";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/features/canvas/types/screens";

function MessageBubble({ message }: { message: ChatMessage }) {
  const time = message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return (
    <div className={cn("flex gap-2.5", message.role === "user" ? "flex-row-reverse" : "flex-row")}>
      {message.role === "assistant" && !message.isError ? (
        <div className="relative mt-0.5 size-7 shrink-0 overflow-hidden rounded-md ">
          <Image src="/brand.webp" alt="Lateron" fill sizes="58px" className="object-cover" />
        </div>
      ) : (
        <div className={cn(
          "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border text-[10px] font-mono font-bold uppercase",
          message.isError ? "border-red-500/20 bg-red-500/10 text-red-500" : "border-[#27272A] bg-[#18181B] text-[#71717A]"
        )}>
          {message.isError ? "!" : "You"}
        </div>
      )}
      <div className={cn("flex max-w-[85%] flex-col gap-1", message.role === "user" ? "items-end" : "items-start")}>
        <div className={cn(
          "rounded-lg border px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap",
          message.isError
            ? "border-red-500/10 bg-red-500/5 text-red-400"
            : message.role === "user"
              ? "border-[#27272A] bg-[#18181B] text-[#FAFAFA]"
              : "border-[#27272A]/50 bg-[#18181B]/40 text-[#A1A1AA]"
        )}>
          {message.content}
          {message.isStreaming && <span className="ml-1 inline-block h-3 w-1 animate-pulse bg-amber-500 align-middle" />}
        </div>
        <span className="px-1 text-[9px] font-mono tracking-wide text-[#71717A] tabular-nums">{time}</span>
      </div>
    </div>
  );
}

export default memo(MessageBubble);
