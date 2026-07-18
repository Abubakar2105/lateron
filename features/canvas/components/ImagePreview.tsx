"use client";
import React, { useEffect, memo } from "react";
import { cn } from "@/lib/utils";
import { ScreenImage } from "@/features/canvas/types/screens";
import { Download, X, ChevronLeft, ChevronRight } from "lucide-react";
import { isLikelyMobile } from "../lib/canvas-util";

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
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && currentIndex > 0) onNavigate("prev");
      if (e.key === "ArrowRight" && currentIndex < totalCount - 1)
        onNavigate("next");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onNavigate, currentIndex, totalCount]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-[#09090B]/95 backdrop-blur-md" />
      <div
        className="relative z-10 flex flex-col items-center max-w-[90vw] max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button Top-Right Corner */}
        <button
          onClick={onClose}
          className="absolute -top-12 right-0 p-2 text-[#71717A] hover:text-[#E4E4E7] transition-colors cursor-pointer"
        >
          <X className="size-5" />
        </button>

        {/* Navigation Overlays */}
        {currentIndex > 0 && (
          <button
            onClick={() => onNavigate("prev")}
            className="absolute left-[-70px] top-1/2 -translate-y-1/2 p-2.5 bg-[#18181B] border border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA] rounded-md transition-all cursor-pointer active:scale-95"
          >
            <ChevronLeft className="size-4" />
          </button>
        )}
        {currentIndex < totalCount - 1 && (
          <button
            onClick={() => onNavigate("next")}
            className="absolute right-[-70px] top-1/2 -translate-y-1/2 p-2.5 bg-[#18181B] border border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA] rounded-md transition-all cursor-pointer active:scale-95"
          >
            <ChevronRight className="size-4" />
          </button>
        )}

        {/* Central Display Shell */}
        {image.imageUrl && (
          <div
            className={cn(
              "overflow-hidden border border-[#27272A] bg-[#18181B]",
              isLikelyMobile(image)
                ? "rounded-[1.75rem] max-h-[80vh] p-2.5 bg-[#09090B]"
                : "rounded-lg"
            )}
          >
            <img
              src={image.imageUrl}
              alt={image.name}
              className={cn(
                "max-w-[85vw] object-contain block",
                isLikelyMobile(image) ? "rounded-[1.25rem]" : "rounded-sm"
              )}
              style={{ maxHeight: isLikelyMobile(image) ? "76vh" : "75vh" }}
            />
          </div>
        )}

        {/* Context Control Actions Footer */}
        <div className="mt-5 flex items-center justify-between w-full px-1">
          <div>
            <p className="text-xs font-medium text-[#FAFAFA]">
              {image.name}
            </p>
          </div>
          <div className="flex items-center gap-4">
            {totalCount > 1 && (
              <span className="text-[11px] text-[#71717A] font-mono tracking-wider tabular-nums">
                {currentIndex + 1} / {totalCount}
              </span>
            )}
            <button
              onClick={onDownload}
              className="flex items-center gap-1.5 bg-[#FAFAFA] text-[#09090B] hover:bg-[#E4E4E7] px-3.5 py-1.5 rounded text-xs font-medium font-mono uppercase tracking-wider transition-colors cursor-pointer active:scale-[0.99]"
            >
              <Download className="size-3.5 shrink-0" />
              Download
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

export default memo(ImagePreview);