// MessageBubble.tsx
"use client";
import React, { memo } from "react";
import { cn } from "@/lib/utils";
import { ImageIcon } from "lucide-react";

function MessageBubble({ message }: { message: any }) {
  const formatTime = (date: Date) =>
    date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <div
      className={cn(
        "flex gap-2.5",
        message.role === "user" ? "flex-row-reverse" : "flex-row"
      )}
    >
      <div className="shrink-0 mt-0.5">
        {message.role === "assistant" ? (
          <div
            className={cn(
              "h-7 w-7 rounded-md flex items-center justify-center border overflow-hidden",
              message.isError
                ? "bg-red-500/10 border-red-500/20"
                : "bg-[#18181B] border-[#27272A]"
            )}
          >
            {message.isError ? (
              <span className="text-red-500 text-[10px] font-bold">!</span>
            ) : (
              <img
                src="/dooodle.webp"
                alt=""
                className="size-full object-contain select-none"
                draggable={false}
              />
            )}
          </div>
        ) : (
          <div className="h-7 w-7 rounded-md bg-[#18181B] border border-[#27272A] flex items-center justify-center">
            <span className="text-[10px] font-mono font-bold text-[#71717A] uppercase tracking-wider">
              You
            </span>
          </div>
        )}
      </div>

      <div
        className={cn(
          "flex flex-col gap-1",
          message.role === "user" ? "items-end" : "items-start"
        )}
      >
        <div
          className={cn(
            "rounded-lg px-3.5 py-2.5 max-w-full border",
            message.isError
              ? "bg-red-500/5 text-red-400 border-red-500/10"
              : message.role === "user"
              ? "bg-[#18181B] text-[#FAFAFA] border-[#27272A]"
              : "bg-[#18181B]/40 text-[#A1A1AA] border-[#27272A]/50"
          )}
        >
          {message.content && (
            <p className="text-[13px] leading-relaxed whitespace-pre-wrap">
              {message.content}
            </p>
          )}

          {message.isStreaming && (
            <div className="flex items-center gap-1 mt-1.5">
              <span className="block w-1 h-1 rounded-full bg-amber-500 animate-bounce" />
              <span
                className="block w-1 h-1 rounded-full bg-amber-500 animate-bounce"
                style={{ animationDelay: "120ms" }}
              />
              <span
                className="block w-1 h-1 rounded-full bg-amber-500 animate-bounce"
                style={{ animationDelay: "240ms" }}
              />
            </div>
          )}

          {message.imagePreviews && message.imagePreviews.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {message.imagePreviews.map((src: string, i: number) => (
                <div
                  key={i}
                  className="w-20 h-14 rounded bg-[#09090B] border border-[#27272A] overflow-hidden"
                >
                  <img src={src} alt="" className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          )}

          {!message.imagePreviews && message.imageIds && message.imageIds.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {message.imageIds.map((id: string) => (
                <div
                  key={id}
                  className="w-20 h-14 rounded bg-[#09090B] border border-[#27272A] flex items-center justify-center"
                >
                  <ImageIcon className="size-3.5 text-[#27272A]" />
                </div>
              ))}
            </div>
          )}
        </div>
        <span className="text-[9px] text-[#71717A] px-1 font-mono tracking-wide tabular-nums">
          {formatTime(message.timestamp)}
        </span>
      </div>
    </div>
  );
}

export default memo(MessageBubble);