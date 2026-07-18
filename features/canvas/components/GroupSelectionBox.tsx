"use client";
import React, { memo } from "react";
import { cn } from "@/lib/utils";
import { ScreenImage } from "@/features/canvas/types/screens";
import {
  ResizeDir,
  RESIZE_DIRS,
  CURSOR_KEYWORD_FOR_DIR,
  CURSOR_CLASS_FOR_DIR,
  getHandleStyle,
  getGroupBounds,
  getFrameDimensions,
  clamp,
  RESIZE_MIN_W,
  RESIZE_MAX_W,
  RESIZE_MIN_H,
  RESIZE_MAX_H,
} from "../lib/canvas-util";

const GroupSelectionBox = memo(function GroupSelectionBox({
  images,
  selectedImageIds,
  zoom,
  onUpdate,
}: {
  images: ScreenImage[];
  selectedImageIds: string[];
  zoom: number;
  onUpdate: (id: string, data: Partial<ScreenImage>) => void;
}) {
  const bounds = getGroupBounds(images, selectedImageIds);
  if (!bounds) return null;
  const borderWidth = Math.max(1, 1.5 / zoom);

  const handleResizeStart = (dir: ResizeDir) => (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const startGroupW = bounds.w;
    const startGroupH = bounds.h;
    const anchorX = dir.includes("w") ? bounds.maxX : bounds.minX;
    const anchorY = dir.includes("n") ? bounds.maxY : bounds.minY;
    const affectsWidth = dir.includes("e") || dir.includes("w");
    const affectsHeight = dir.includes("n") || dir.includes("s");
    const startItems = selectedImageIds.map((id) => {
      const img = images.find((i) => i.id === id)!;
      const dim = getFrameDimensions(img);
      return { id, x: img.x, y: img.y, w: dim.w, h: dim.h };
    });
    document.body.style.cursor = CURSOR_KEYWORD_FOR_DIR[dir];
    document.body.style.userSelect = "none";
    const handleMove = (me: MouseEvent) => {
      const dx = (me.clientX - startX) / zoom;
      const dy = (me.clientY - startY) / zoom;
      const lockAspect = affectsWidth && affectsHeight && me.shiftKey;
      let scaleX = 1;
      let scaleY = 1;
      if (affectsWidth) {
        const newGroupW = Math.max(
          40,
          startGroupW + (dir.includes("e") ? dx : -dx)
        );
        scaleX = newGroupW / startGroupW;
      }
      if (affectsHeight) {
        const newGroupH = Math.max(
          40,
          startGroupH + (dir.includes("s") ? dy : -dy)
        );
        scaleY = newGroupH / startGroupH;
      }
      if (lockAspect) {
        const scale = Math.max(scaleX, scaleY);
        scaleX = scale;
        scaleY = scale;
      }
      startItems.forEach((item) => {
        let newW = item.w;
        let newH = item.h;
        let newX = item.x;
        let newY = item.y;
        if (affectsWidth) {
          newW = clamp(item.w * scaleX, RESIZE_MIN_W, RESIZE_MAX_W);
          newX = anchorX + (item.x - anchorX) * scaleX;
        }
        if (affectsHeight) {
          newH = clamp(item.h * scaleY, RESIZE_MIN_H, RESIZE_MAX_H);
          newY = anchorY + (item.y - anchorY) * scaleY;
        }
        onUpdate(item.id, {
          displayW: Math.round(newW),
          displayH: Math.round(newH),
          x: newX,
          y: newY,
        });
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
      className="absolute pointer-events-none z-20"
      style={{
        left: bounds.minX - 8 / zoom,
        top: bounds.minY - 8 / zoom,
        width: bounds.w + 16 / zoom,
        height: bounds.h + 16 / zoom,
        border: `${borderWidth}px dashed rgba(245, 158, 11, 0.75)`,
        borderRadius: 6 / zoom,
      }}
    >
      {RESIZE_DIRS.map((dir) => (
        <div
          key={dir}
          className={cn(
            "absolute bg-[#09090B] border border-amber-500 pointer-events-auto hover:bg-amber-500 transition-colors rounded-sm",
            CURSOR_CLASS_FOR_DIR[dir]
          )}
          style={getHandleStyle(dir, zoom)}
          onMouseDown={handleResizeStart(dir)}
        />
      ))}
    </div>
  );
});

export default GroupSelectionBox;