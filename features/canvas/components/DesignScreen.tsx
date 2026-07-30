"use client";

import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { getHTMLWrapper, prepareFrameHtml } from "@/lib/html-wrapper";
import { ScreenImage } from "@/features/canvas/types/screens";
import { AlertCircle, LoaderCircle } from "lucide-react";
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
  getDesignViewportHeight,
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
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isFrameReady, setIsFrameReady] = useState(false);
  const frameId = image.canvasId ?? image.id;
  const documentHtml = useMemo(
    () => getHTMLWrapper(
      image.htmlContent,
      image.name,
      frameId,
      getDesignViewportHeight(image.viewport)
    ),
    [frameId, image.htmlContent, image.name, image.viewport]
  );
  const frameScale = w / image.width;
  const renderedHtml = image.streamedHtml ?? image.htmlContent;

  const publishFrameHtml = useCallback(() => {
    if (!renderedHtml) return;
    iframeRef.current?.contentWindow?.postMessage({
      type: "STREAM_HTML",
      frameId,
      html: prepareFrameHtml(renderedHtml),
    }, "*");
  }, [frameId, renderedHtml]);

  useEffect(() => {
    publishFrameHtml();
  }, [publishFrameHtml]);

  useEffect(() => {
    const handleFrameHeight = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (event.data?.type !== "FRAME_HEIGHT" || event.data.frameId !== frameId) return;
      const height = Number(event.data.height);
      if (!Number.isFinite(height) || height <= 0) return;
      setIsFrameReady(true);
      if (Math.abs(height - image.height) <= 5) return;
      onUpdate(image.id, { height, displayH: undefined });
    };
    window.addEventListener("message", handleFrameHeight);
    return () => window.removeEventListener("message", handleFrameHeight);
  }, [frameId, image.id, image.height, onUpdate]);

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
        "absolute transition-[border-color,box-shadow] duration-150 group overflow-visible",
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
        {isGenerating && !image.streamedHtml && !image.htmlContent && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#0A0A0A] text-center">
            <div className="grid size-10 place-items-center rounded-md border border-[#2A2A2A] bg-[#111111]">
              <LoaderCircle className="size-4 animate-spin text-[#FFB800]" />
            </div>
            <div>
              <p className="text-[12px] font-medium text-[#E4E4E7]">Preparing your design</p>
              <p className="mt-1 text-[10px] text-[#71717A]">Live preview will begin shortly</p>
            </div>
          </div>
        )}

        {(isGenerating || image.htmlContent) && (
          <iframe
            ref={iframeRef}
            data-canvas-frame-id={frameId}
            title={image.name}
            srcDoc={documentHtml}
            sandbox="allow-scripts"
            onLoad={publishFrameHtml}
            className={cn(
              "origin-top-left border-0 bg-white pointer-events-none transition-opacity duration-150",
              isFrameReady ? "opacity-100" : "opacity-0"
            )}
            style={{
              width: image.width,
              height: image.height,
              transform: `scale(${frameScale})`,
            }}
          />
        )}

        {isGenerating && (image.streamedHtml || image.htmlContent) && (
          <div className="absolute inset-x-0 top-0 flex h-9 items-center gap-2 border-b border-[#2A2A2A] bg-[#0A0A0A]/85 px-3 backdrop-blur-sm">
            <LoaderCircle className="size-3 animate-spin text-[#FFB800]" />
            <span className="text-[10px] font-medium text-[#D4D4D8]">
              {image.streamedHtml ? "Building live preview" : "Updating design"}
            </span>
          </div>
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