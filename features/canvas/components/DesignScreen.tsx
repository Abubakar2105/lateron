"use client";

import React, { memo } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { ScreenImage } from "@/features/canvas/types/screens";
import { AlertCircle } from "lucide-react";
import {
  ResizeDir,
  RESIZE_DIRS,
  DRAG_THRESHOLD,
  RESIZE_MIN_W,
  RESIZE_MAX_W,
  RESIZE_MIN_H,
  RESIZE_MAX_H,
  CURSOR_KEYWORD_FOR_DIR,
  CURSOR_CLASS_FOR_DIR,
  getHandleStyle,
  getFrameDimensions,
  isLikelyMobile,
  clamp,
} from "../lib/canvas-util";

function DesignScreen({
  image,
  zoom,
  activeTool,
  isSpacePanning,
  allImagesRef,
  isSelected,
  isPreviewHover,
  isSoleSelection,
  selectedIdsRef,
  onSelect,
  onSelectOnly,
  onPreview,
  onUpdate,
}: {
  image: ScreenImage;
  zoom: number;
  activeTool: string;
  isSpacePanning: boolean;
  // Refs, not arrays: these are only read inside event handlers (drag start),
  // never during render. Passing them as refs keeps DesignScreen's memo intact
  // so a new `images` array reference on every drag/pan mousemove doesn't
  // re-render all N frames — only the frame whose own props actually changed.
  allImagesRef: React.RefObject<ScreenImage[]>;
  isSelected: boolean;
  isPreviewHover: boolean;
  // Whether this frame is the only selected one — a plain boolean (reactive,
  // but changes identity only when the answer flips) so we can gate the resize
  // handles during render without taking the whole selectedImageIds array.
  isSoleSelection: boolean;
  selectedIdsRef: React.RefObject<string[]>;
  onSelect: (id: string, e: React.MouseEvent) => void;
  onSelectOnly: (id: string) => void;
  onPreview: (image: ScreenImage) => void;
  onUpdate: (id: string, data: Partial<ScreenImage>) => void;
}) {
  const { w, h } = getFrameDimensions(image);
  const isMobile = isLikelyMobile(image);
  const isGenerating = image.status === "generating";
  const isError = image.status === "error";
  const isDone = image.status === "done";

  // ---> AUTO-DETECT NATIVE IMAGE SIZE <---
  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    const img = e.currentTarget;
    if (img.naturalWidth && img.naturalHeight && !image.width && !image.height) {
      onUpdate(image.id, { 
        width: img.naturalWidth, 
        height: img.naturalHeight 
      });
    }
  };

  const handleDragStart = (e: React.MouseEvent) => {
    if (activeTool === "hand" || isSpacePanning) return;
    if (isGenerating || isError) return;
    e.stopPropagation();
    const shiftKey = e.shiftKey;
    const selectedIds = selectedIdsRef.current;
    const wasAlreadySelected = selectedIds.includes(image.id);
    if (shiftKey) {
      onSelect(image.id, e);
    } else if (!wasAlreadySelected) {
      onSelectOnly(image.id);
    }
    const startX = e.clientX;
    const startY = e.clientY;
    let dragged = false;
    const idsToMove =
      shiftKey || !wasAlreadySelected ? [image.id] : selectedIds;
    const allImages = allImagesRef.current;
    const startPositions = idsToMove.map((id) => {
      const img = allImages.find((i) => i.id === id);
      return { id, x: img?.x || 0, y: img?.y || 0 };
    });
    const handleMove = (me: MouseEvent) => {
      const dxPx = me.clientX - startX;
      const dyPx = me.clientY - startY;
      if (Math.abs(dxPx) > DRAG_THRESHOLD || Math.abs(dyPx) > DRAG_THRESHOLD)
        dragged = true;
      const dx = dxPx / zoom;
      const dy = dyPx / zoom;
      startPositions.forEach((pos) => {
        onUpdate(pos.id, { x: pos.x + dx, y: pos.y + dy });
      });
    };
    const handleUp = () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
      if (!dragged && !shiftKey && wasAlreadySelected) {
        onSelectOnly(image.id);
      }
    };
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
  };

  const handleResizeStart = (dir: ResizeDir) => (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const startW = w;
    const startH = h;
    const startPosX = image.x;
    const startPosY = image.y;
    const aspectRatio = startH / startW;
    const affectsRight = dir.includes("e");
    const affectsLeft = dir.includes("w");
    const affectsTop = dir.includes("n");
    const affectsBottom = dir.includes("s");
    const affectsWidth = affectsRight || affectsLeft;
    const affectsHeight = affectsTop || affectsBottom;
    document.body.style.cursor = CURSOR_KEYWORD_FOR_DIR[dir];
    document.body.style.userSelect = "none";
    const handleMove = (me: MouseEvent) => {
      const dx = (me.clientX - startX) / zoom;
      const dy = (me.clientY - startY) / zoom;
      const lockAspect = affectsWidth && affectsHeight && me.shiftKey;
      let newW = startW;
      let newH = startH;
      if (affectsWidth)
        newW = clamp(
          startW + (affectsRight ? dx : -dx),
          RESIZE_MIN_W,
          RESIZE_MAX_W
        );
      if (affectsHeight)
        newH = clamp(
          startH + (affectsBottom ? dy : -dy),
          RESIZE_MIN_H,
          RESIZE_MAX_H
        );
      if (lockAspect) {
        if (Math.abs(dx) > Math.abs(dy))
          newH = clamp(newW * aspectRatio, RESIZE_MIN_H, RESIZE_MAX_H);
        else newW = clamp(newH / aspectRatio, RESIZE_MIN_W, RESIZE_MAX_W);
      }
      const newX = affectsLeft ? startPosX + (startW - newW) : startPosX;
      const newY = affectsTop ? startPosY + (startH - newH) : startPosY;
      onUpdate(image.id, {
        displayW: Math.round(newW),
        displayH: Math.round(newH),
        x: newX,
        y: newY,
      });
    };
    const handleUp = () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
  };

  return (
    <div
      data-screen-id={image.id}
      className={cn(
        "absolute transition-all duration-150 group overflow-visible",
        isMobile
          ? "rounded-[1.5rem] border-[5px] border-[#0A0A0A] bg-[#0A0A0A]"
          : "rounded-xl border border-[#2A2A2A] bg-[#000000]",
        isSelected && "ring-2 ring-[#FFB800] ring-offset-2 ring-offset-[#020202] z-10 border-transparent",
        isPreviewHover &&
          !isSelected &&
          "ring-2 ring-[#FFB800]/40 ring-offset-2 ring-offset-[#020202] z-10",
        !isSelected && !isPreviewHover && "hover:border-[#3A3A3A]",
        activeTool === "select" &&
          !isSpacePanning &&
          !isGenerating &&
          !isError &&
          "cursor-grab active:cursor-grabbing"
      )}
      style={{
        left: image.x,
        top: image.y,
        width: w,
        height: h,
      }}
      onMouseDown={handleDragStart}
      onDoubleClick={isDone ? () => onPreview(image) : undefined}
    >
      {/* Mobile Dynamic Island / Camera Notch */}
      {isDone && isMobile && (
        <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-16 h-3.5 bg-[#020202] rounded-full z-20 border border-[#2A2A2A]/40" />
      )}
      
      <div className="relative w-full h-full bg-[#0A0A0A] overflow-hidden rounded-lg">
        
        {/* Minimal Dark Wireframe Skeleton */}
        {isGenerating && (
          <div className="absolute inset-0 bg-[#020202] animate-pulse overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-[#2A2A2A]">
              <div className="w-16 h-2 bg-[#1C1C1C] rounded" />
              <div className="flex-1" />
              <div className="w-6 h-2 bg-[#1C1C1C] rounded" />
              <div className="w-6 h-2 bg-[#1C1C1C] rounded" />
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-2 pt-2">
                <div className="h-3 bg-[#1C1C1C] rounded w-3/4" />
                <div className="h-3 bg-[#1C1C1C] rounded w-1/2" />
              </div>
              <div className="h-2 bg-[#1C1C1C]/60 rounded w-full" />
              <div className="h-2 bg-[#1C1C1C]/60 rounded w-5/6" />
              <div className="pt-4 flex gap-2">
                <div className="h-7 w-20 bg-[#1C1C1C] rounded" />
                <div className="h-7 w-16 border border-[#2A2A2A] rounded" />
              </div>
              <div className="grid grid-cols-3 gap-2 pt-4">
                <div className="aspect-square bg-[#1C1C1C]/40 rounded" />
                <div className="aspect-square bg-[#1C1C1C]/40 rounded" />
                <div className="aspect-square bg-[#1C1C1C]/40 rounded" />
              </div>
            </div>
          </div>
        )}

        {/* Finished Canvas Surface */}
        {isDone && image.imageUrl && (
          // next/image routes the full-res Cloudinary source through the
          // same-origin /_next/image optimizer (AVIF/WebP, resized to the frame
          // box via `sizes`) — the formats configured in next.config.ts that the
          // raw <img> never used. `fill` positions it against the relative
          // parent. crossOrigin stays "anonymous" so the html-to-image thumbnail
          // capture doesn't taint the canvas; unoptimized would defeat the whole
          // point, and serving from same-origin keeps the snapshot untainted.
          <Image
            src={image.imageUrl}
            alt={image.name}
            fill
            // Frames render at bounded widths on the canvas; cap the optimizer's
            // target so it doesn't fetch full-res for a ~600px box.
            sizes="(max-width: 768px) 90vw, 600px"
            crossOrigin="anonymous"
            className="object-cover pointer-events-none brightness-[0.95] contrast-[1.05]"
            onLoad={handleImageLoad}
          />
        )}
        
        {/* Fallback Failure Surface */}
        {isError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#020202] p-4">
            <div className="size-7 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center">
              <AlertCircle className="size-3.5 text-red-400" />
            </div>
            <p className="text-[10px] uppercase font-mono font-medium tracking-[0.1em] text-[#5C5C5C]">
              Pipeline Error
            </p>
          </div>
        )}
      </div>
      
      {/* Active Selection Nodes */}
      {isSelected &&
        (isDone || isError) &&
        isSoleSelection &&
        RESIZE_DIRS.map((dir) => (
          <div
            key={dir}
            className={cn(
              "absolute bg-[#020202] border border-[#FFB800] z-30 transition-colors rounded-sm hover:bg-[#FFB800] resize-handle",
              CURSOR_CLASS_FOR_DIR[dir]
            )}
            style={getHandleStyle(dir, zoom)}
            onMouseDown={handleResizeStart(dir)}
          />
        ))}
    </div>
  );
}

export default memo(DesignScreen);