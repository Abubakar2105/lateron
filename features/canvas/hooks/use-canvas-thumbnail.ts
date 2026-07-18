/**
 * features/canvas/hooks/use-canvas-thumbnail.ts
 *
 * Captures a snapshot of the canvas viewport and stores it as the project's
 * dashboard preview.
 *
 * We capture `containerRef` — the visible viewport — so the thumbnail is
 * literally "whatever is centered on the canvas" at capture time, no bounds
 * math or transform juggling. It fires at most once per mount, the first time a
 * generation completes, and only when the project has no preview yet. That
 * matches "capture on first generation, not every one" while still back-filling
 * a preview for a project that was created before it had one.
 *
 * The whole thing is best-effort and fire-and-forget: a capture or upload
 * failure is logged and swallowed, never surfaced to the user and never
 * blocking generation.
 */

"use client";

import { useEffect, useRef } from "react";
import { toJpeg } from "html-to-image";
import axios from "axios";
import type { LoadingStatusType } from "@/features/canvas/context/canvas-context";

export function useCanvasThumbnail(params: {
  projectId: string;
  containerRef: React.RefObject<HTMLDivElement | null>;
  loadingStatus: LoadingStatusType | null;
  hasImages: boolean;
  /** Whether the project already had a stored preview when the canvas loaded. */
  initialHasThumbnail: boolean;
}) {
  const { projectId, containerRef, loadingStatus, hasImages, initialHasThumbnail } = params;

  // Guard so we attempt the capture at most once per mount.
  const capturedRef = useRef(false);

  useEffect(() => {
    if (capturedRef.current) return;
    if (initialHasThumbnail) return; // already has a preview — leave it
    if (loadingStatus !== "completed") return;
    if (!hasImages) return;
    const el = containerRef.current;
    if (!el) return;

    capturedRef.current = true;

    // Let the final image paint before capturing (the "completed" state flips
    // as the frame swaps in). One short delay is enough; this is not on any
    // critical path.
    const timer = setTimeout(async () => {
      try {
        const dataUrl = await toJpeg(el, {
          quality: 0.8,
          // Cap device-pixel-ratio so the capture stays small; the server
          // downscales to 800px anyway.
          pixelRatio: 1,
          // Skip nodes that can taint the canvas or add noise (toolbars etc.).
          filter: (node) =>
            !(node instanceof HTMLElement && node.dataset.canvasExcludeFromCapture === "true"),
        });

        // Fire-and-forget. A non-2xx (e.g. cloudinary-not-configured) is fine.
        await axios.post(`/api/project/${projectId}/thumbnail`, { dataUrl }, {
          validateStatus: () => true,
        });
      } catch (err) {
        // Non-critical — reset the guard so a later completion can retry.
        capturedRef.current = false;
        console.warn("[canvas-thumbnail] capture failed:", err);
      }
    }, 900);

    return () => clearTimeout(timer);
  }, [projectId, containerRef, loadingStatus, hasImages, initialHasThumbnail]);
}
