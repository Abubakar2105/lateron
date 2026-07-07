"use client";

import { useEffect, useRef, useState } from "react";

export function useCanvasGestures() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 40, y: 5 });
  const [scale, setScale] = useState(0.53);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();

      // Trackpad Pinch or Ctrl + Scroll wheel = Zoom
      if (e.ctrlKey || e.metaKey) {
        const zoomFactor = 1.05;
        const nextScale = e.deltaY < 0 ? scale * zoomFactor : scale / zoomFactor;
        setScale(Math.min(Math.max(nextScale, 0.1), 3));
      } else {
        // Trackpad Two-Finger Scroll or Standard Mouse Wheel = Free Pan
        setPan((prev) => ({
          x: prev.x - e.deltaX,
          y: prev.y - e.deltaY,
        }));
      }
    };

    // Passive false is mandatory to intercept native scroll drops over child iframes
    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => container.removeEventListener("wheel", handleWheel);
  }, [scale]);

  return { containerRef, pan, scale, setScale, setPan };
}