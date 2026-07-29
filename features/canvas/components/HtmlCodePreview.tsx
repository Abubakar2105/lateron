"use client";

import React, { memo, useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileCode2,
  X,
} from "lucide-react";
import { ScreenImage } from "@/features/canvas/types/screens";
import { downloadHtml } from "@/features/canvas/lib/download";
import { getExportHtml } from "@/lib/html-wrapper";

const HTML_TOKEN_PATTERN = /<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|<\/?[A-Za-z][^>]*>/gi;
const TAG_TOKEN_PATTERN = /(\s+|<\/?|\/?>|=|"[^"]*"|'[^']*'|[^\s=<>]+|.)/g;

function highlightTag(tag: string, key: string) {
  const tokens = tag.match(TAG_TOKEN_PATTERN) ?? [tag];
  let expectsTagName = false;

  return tokens.map((token, index) => {
    let className = "text-[#D4D4D8]";
    if (token === "<" || token === "</") {
      className = "text-[#71717A]";
      expectsTagName = true;
    } else if (token === ">" || token === "/>") {
      className = "text-[#71717A]";
    } else if (expectsTagName && !/^\s+$/.test(token)) {
      className = "text-[#F472B6]";
      expectsTagName = false;
    } else if (/^['"]/.test(token)) {
      className = "text-[#A7F3D0]";
    } else if (token === "=") {
      className = "text-[#71717A]";
    } else if (!/^\s+$/.test(token)) {
      className = "text-[#FBBF24]";
    }

    return (
      <span key={`${key}-${index}`} className={className}>
        {token}
      </span>
    );
  });
}

function highlightHtml(html: string) {
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;

  HTML_TOKEN_PATTERN.lastIndex = 0;
  while ((match = HTML_TOKEN_PATTERN.exec(html)) !== null) {
    if (match.index > cursor) {
      nodes.push(
        <span key={`text-${cursor}`} className="text-[#D4D4D8]">
          {html.slice(cursor, match.index)}
        </span>
      );
    }

    const token = match[0];
    if (token.startsWith("<!--")) {
      nodes.push(
        <span key={`comment-${match.index}`} className="text-[#6A9955]">
          {token}
        </span>
      );
    } else if (/^<!doctype/i.test(token)) {
      nodes.push(
        <span key={`doctype-${match.index}`} className="text-[#C084FC]">
          {token}
        </span>
      );
    } else {
      nodes.push(...highlightTag(token, `tag-${match.index}`));
    }
    cursor = match.index + token.length;
  }

  if (cursor < html.length) {
    nodes.push(
      <span key={`text-${cursor}`} className="text-[#D4D4D8]">
        {html.slice(cursor)}
      </span>
    );
  }

  return nodes;
}

function HtmlCodePreview({
  frames,
  initialIndex,
  onClose,
}: {
  frames: ScreenImage[];
  initialIndex: number;
  onClose: () => void;
}) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [copyState, setCopyState] = useState<{
    frameId: string;
    status: "copied" | "failed";
  } | null>(null);
  const frame = frames[currentIndex];
  const copyStatus = copyState?.frameId === frame?.id ? copyState.status : "idle";
  const documentHtml = useMemo(
    () => frame ? getExportHtml(frame.htmlContent, frame.name) : "",
    [frame]
  );
  const highlightedHtml = useMemo(
    () => highlightHtml(documentHtml),
    [documentHtml]
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") {
        setCurrentIndex((index) => Math.max(0, index - 1));
      }
      if (event.key === "ArrowRight") {
        setCurrentIndex((index) => Math.min(frames.length - 1, index + 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [frames.length, onClose]);

  if (!frame) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(documentHtml);
      setCopyState({ frameId: frame.id, status: "copied" });
    } catch {
      setCopyState({ frameId: frame.id, status: "failed" });
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-[#09090B]/95 backdrop-blur-md sm:p-6"
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="html-code-title"
        className="flex h-[100dvh] w-full flex-col overflow-hidden border-[#27272A] bg-[#0A0A0A] shadow-2xl sm:max-h-[900px] sm:max-w-6xl sm:rounded-xl sm:border"
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#27272A] p-3 sm:p-4">
          <div className="min-w-0">
            <h2 id="html-code-title" className="truncate text-sm font-semibold text-[#FAFAFA]">
              {frame.name}
            </h2>
            <p className="mt-1 text-[10px] font-mono uppercase tracking-wider text-[#71717A]">
              HTML source{frames.length > 1 ? ` · ${currentIndex + 1} of ${frames.length}` : ""}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {frames.length > 1 && (
              <div className="flex items-center rounded-lg border border-[#27272A] bg-[#18181B] p-1">
                <button
                  onClick={() => setCurrentIndex((index) => Math.max(0, index - 1))}
                  disabled={currentIndex === 0}
                  aria-label="Previous HTML file"
                  className="flex size-8 items-center justify-center rounded text-[#A8A8A8] hover:bg-[#27272A] hover:text-white disabled:pointer-events-none disabled:opacity-30"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  onClick={() => setCurrentIndex((index) => Math.min(frames.length - 1, index + 1))}
                  disabled={currentIndex === frames.length - 1}
                  aria-label="Next HTML file"
                  className="flex size-8 items-center justify-center rounded text-[#A8A8A8] hover:bg-[#27272A] hover:text-white disabled:pointer-events-none disabled:opacity-30"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            )}
            <button
              onClick={onClose}
              aria-label="Close HTML source"
              className="rounded-lg p-2 text-[#71717A] hover:bg-[#27272A] hover:text-white"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div role="tablist" aria-label="Source files" className="flex shrink-0 items-center overflow-x-auto border-b border-[#27272A] bg-[#111113] px-3 pt-2 sm:px-4">
          <div role="tab" aria-selected="true" className="flex h-9 shrink-0 items-center gap-2 border-x border-t border-[#27272A] bg-[#0A0A0A] px-3 text-[11px] text-[#E4E4E7]">
            <FileCode2 className="size-3.5 text-[#F97316]" />
            index.html
          </div>
        </div>

        <pre className="min-h-0 flex-1 overflow-auto bg-[#09090B] p-3 font-mono text-[10px] leading-5 sm:p-5 sm:text-xs">
          <code>{highlightedHtml}</code>
        </pre>

        <div className="shrink-0 border-t border-[#27272A] bg-[#18181B]/70 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex sm:items-center sm:justify-between sm:gap-3 sm:p-4">
          <p aria-live="polite" className="mb-2 text-[11px] text-[#71717A] sm:mb-0">
            {copyStatus === "copied"
              ? "HTML copied to clipboard"
              : copyStatus === "failed"
                ? "Could not access the clipboard"
                : "Review the source before exporting"}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <button
              onClick={handleCopy}
              className="flex min-w-0 items-center justify-center gap-1.5 rounded-lg border border-[#3F3F46] px-2.5 py-2.5 text-xs font-medium text-[#E4E4E7] hover:bg-[#27272A] sm:px-3 sm:py-2"
            >
              {copyStatus === "copied" ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
              {copyStatus === "copied" ? "Copied" : "Copy code"}
            </button>
            <button
              onClick={() => downloadHtml(documentHtml, frame.name)}
              className="flex min-w-0 items-center justify-center gap-1.5 rounded-lg bg-[#FAFAFA] px-2.5 py-2.5 text-xs font-medium text-[#09090B] hover:bg-[#E4E4E7] sm:px-3 sm:py-2"
            >
              <Download className="size-3.5 shrink-0" /> <span className="truncate">Download HTML</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(HtmlCodePreview);
