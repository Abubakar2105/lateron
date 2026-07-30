"use client";

import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import { Code2, Download, LoaderCircle, X, ChevronLeft, ChevronRight } from "lucide-react";
import { ScreenImage } from "@/features/canvas/types/screens";
import { downloadFramePng } from "@/features/canvas/lib/download";
import { getDesignViewportHeight } from "@/features/canvas/lib/canvas-util";
import { getHTMLWrapper } from "@/lib/html-wrapper";

function ImagePreview({
  image,
  totalCount,
  currentIndex,
  onClose,
  onNavigate,
  onDownload,
}: {
  image: ScreenImage;
  totalCount: number;
  currentIndex: number;
  onClose: () => void;
  onNavigate: (dir: "prev" | "next") => void;
  onDownload: () => void;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isDownloadingPng, setIsDownloadingPng] = useState(false);
  const [pngError, setPngError] = useState<string | null>(null);
  const frameId = image.canvasId ?? image.id;
  const documentHtml = useMemo(
    () => getHTMLWrapper(
      image.htmlContent,
      image.name,
      frameId,
      getDesignViewportHeight(image.viewport)
    ),
    [image.htmlContent, image.name, image.viewport, frameId]
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft" && currentIndex > 0) onNavigate("prev");
      if (event.key === "ArrowRight" && currentIndex < totalCount - 1) onNavigate("next");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onNavigate, currentIndex, totalCount]);

  const handleDownloadPng = async () => {
    if (!iframeRef.current || isDownloadingPng) return;
    setIsDownloadingPng(true);
    setPngError(null);
    try {
      await downloadFramePng(iframeRef.current, frameId, image.name);
    } catch (error) {
      setPngError(error instanceof Error ? error.message : "Could not download PNG");
    } finally {
      setIsDownloadingPng(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-[#09090B]/95 backdrop-blur-md" />
      <div className="relative z-10 flex h-[90vh] w-[92vw] max-w-[1500px] flex-col" onClick={(event) => event.stopPropagation()}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-[#FAFAFA]">{image.name}</p>
            {pngError && <p className="mt-1 text-[10px] text-red-400">{pngError}</p>}
          </div>
          <div className="flex items-center gap-2">
            {totalCount > 1 && <span className="mr-2 hidden text-[11px] font-mono text-[#71717A] sm:inline">{currentIndex + 1} / {totalCount}</span>}
            <button onClick={onDownload} className="flex items-center gap-1.5 rounded border border-[#3F3F46] px-2.5 py-1.5 text-xs font-medium text-[#E4E4E7] hover:bg-[#27272A] sm:px-3">
              <Code2 className="size-3.5" /> <span className="hidden sm:inline">View HTML</span><span className="sm:hidden">Code</span>
            </button>
            <button
              onClick={handleDownloadPng}
              disabled={isDownloadingPng}
              className="flex items-center gap-1.5 rounded bg-[#FAFAFA] px-2.5 py-1.5 text-xs font-medium text-[#09090B] hover:bg-[#E4E4E7] disabled:pointer-events-none disabled:opacity-60 sm:px-3"
            >
              {isDownloadingPng ? <LoaderCircle className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
              PNG
            </button>
            <button onClick={onClose} aria-label="Close preview" className="p-2 text-[#71717A] hover:text-[#E4E4E7]">
              <X className="size-5" />
            </button>
          </div>
        </div>
        <div
          className="relative min-h-0 w-full flex-1 self-center overflow-hidden rounded-lg border border-[#27272A] bg-white"
          style={{ maxWidth: image.viewport === "mobile" ? image.width : undefined }}
        >
          <iframe ref={iframeRef} title={image.name} srcDoc={documentHtml} sandbox="allow-scripts" className="h-full w-full border-0" />
          {currentIndex > 0 && (
            <button onClick={() => onNavigate("prev")} aria-label="Previous design" className="absolute left-3 top-1/2 -translate-y-1/2 rounded bg-[#09090B]/85 p-2 text-white hover:bg-[#09090B]">
              <ChevronLeft className="size-4" />
            </button>
          )}
          {currentIndex < totalCount - 1 && (
            <button onClick={() => onNavigate("next")} aria-label="Next design" className="absolute right-3 top-1/2 -translate-y-1/2 rounded bg-[#09090B]/85 p-2 text-white hover:bg-[#09090B]">
              <ChevronRight className="size-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default memo(ImagePreview);
