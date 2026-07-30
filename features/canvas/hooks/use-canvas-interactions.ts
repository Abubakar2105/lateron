import { useEffect, useRef, useState, useCallback } from "react";
import { useCanvasViewport, useCanvasSelection, useCanvasImages } from "@/features/canvas/context/canvas-context";
import { ScreenImage } from "@/features/canvas/types/screens";
import {
  DRAG_THRESHOLD,
  MARGIN_VISIBLE,
  ABSOLUTE_MIN_ZOOM,
  ABSOLUTE_MAX_ZOOM,
  getTouchDist,
  getTouchCenter,
  getPinchTransform,
  getContentBounds,
  getGroupBounds,
} from "../lib/canvas-util";

export function useCanvasInteractions(
  containerRef: React.RefObject<HTMLDivElement | null>,
  imagesRef: React.RefObject<ScreenImage[]>,
  activeTool: "select" | "hand",
  isSpacePanning: boolean,
  setActiveTool: (tool: "select" | "hand") => void,
  setIsSpacePanning: (val: boolean) => void
) {
  const { zoom, setZoom, pan, setPan } = useCanvasViewport();
  const { selectedImageIds, setSelectedImageIds, clearSelection } = useCanvasSelection();
  const { updateImage } = useCanvasImages();

  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionBox, setSelectionBox] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);
  const [previewSelectionIds, setPreviewSelectionIds] = useState<string[]>([]);

  const activeCleanupRef = useRef<(() => void) | null>(null);
  const touchRef = useRef<{
    dist?: number;
    zoom: number;
    center: { x: number; y: number };
    pan: { x: number; y: number };
    startPoint?: { x: number; y: number };
  } | null>(null);

  const clampPan = useCallback(
    (candidate: { x: number; y: number }, zoomValue: number) => {
      const el = containerRef.current;
      const viewportW = el?.clientWidth ?? window.innerWidth;
      const viewportH = el?.clientHeight ?? window.innerHeight;
      const bounds = getContentBounds(imagesRef.current);
      const boundA_X = MARGIN_VISIBLE - zoomValue * bounds.maxX;
      const boundB_X = viewportW - MARGIN_VISIBLE - zoomValue * bounds.minX;
      const boundA_Y = MARGIN_VISIBLE - zoomValue * bounds.maxY;
      const boundB_Y = viewportH - MARGIN_VISIBLE - zoomValue * bounds.minY;
      return {
        x: Math.min(
          Math.max(candidate.x, Math.min(boundA_X, boundB_X)),
          Math.max(boundA_X, boundB_X)
        ),
        y: Math.min(
          Math.max(candidate.y, Math.min(boundA_Y, boundB_Y)),
          Math.max(boundA_Y, boundB_Y)
        ),
      };
    },
    []
  );

  const getMinZoom = useCallback(() => {
    const el = containerRef.current;
    const viewportW = el?.clientWidth ?? window.innerWidth;
    const viewportH = el?.clientHeight ?? window.innerHeight;
    const bounds = getContentBounds(imagesRef.current);
    const contentW = Math.max(1, bounds.maxX - bounds.minX);
    const contentH = Math.max(1, bounds.maxY - bounds.minY);
    return Math.max(
      ABSOLUTE_MIN_ZOOM,
      Math.min(Math.min(viewportW / contentW, viewportH / contentH), 1)
    );
  }, []);

  // --- Zoom & Pan Clamping ---
  useEffect(() => {
    const minZoom = getMinZoom();
    if (zoom < minZoom) {
      setZoom(minZoom);
      return;
    }
    const clamped = clampPan(pan, zoom);
    if (clamped.x !== pan.x || clamped.y !== pan.y) setPan(clamped);
  }, [pan, zoom, clampPan, getMinZoom, setPan, setZoom]);

  // --- Force Cancel on Blur/Leave ---
  useEffect(() => {
    const forceCancel = () => {
      activeCleanupRef.current?.();
      activeCleanupRef.current = null;
      setIsSelecting(false);
      setSelectionBox(null);
      setPreviewSelectionIds([]);
    };
    window.addEventListener("blur", forceCancel);
    document.addEventListener("visibilitychange", forceCancel);
    window.addEventListener("mouseleave", forceCancel);
    return () => {
      window.removeEventListener("blur", forceCancel);
      document.removeEventListener("visibilitychange", forceCancel);
      window.removeEventListener("mouseleave", forceCancel);
    };
  }, []);

  // --- Keyboard Shortcuts ---
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isTyping =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;
      if (isTyping) return;
      
      if (e.key === "Escape") clearSelection();
      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        selectedImageIds.length > 0
      ) {
        e.preventDefault();
        // deleteSelected handled in main component via context
      }
      if (e.code === "Space" && !isSpacePanning) {
        e.preventDefault();
        setIsSpacePanning(true);
      }
      if (e.key === "v" || e.key === "V") setActiveTool("select");
      if (e.key === "h" || e.key === "H") setActiveTool("hand");
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        setIsSpacePanning(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [clearSelection, isSpacePanning, selectedImageIds.length, setActiveTool, setIsSpacePanning]);

  // --- Wheel / Scroll Zoom ---
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const rect = el.getBoundingClientRect();
        const cursorX = e.clientX - rect.left;
        const cursorY = e.clientY - rect.top;
        setZoom((prevZoom) => {
          const delta = e.deltaY > 0 ? -0.08 : 0.08;
          const minZoom = getMinZoom();
          const nextZoom = Math.max(
            minZoom,
            Math.min(ABSOLUTE_MAX_ZOOM, prevZoom + delta)
          );
          const scaleRatio = nextZoom / prevZoom;
          setPan((prevPan) =>
            clampPan(
              {
                x: cursorX - (cursorX - prevPan.x) * scaleRatio,
                y: cursorY - (cursorY - prevPan.y) * scaleRatio,
              },
              nextZoom
            )
          );
          return nextZoom;
        });
        return;
      }
      e.preventDefault();
      const hasHorizontalIntent = Math.abs(e.deltaX) > 0;
      if (hasHorizontalIntent) {
        setPan((prev) =>
          clampPan({ x: prev.x - e.deltaX, y: prev.y - e.deltaY }, zoom)
        );
        return;
      }
      if (e.shiftKey) {
        setPan((prev) => clampPan({ ...prev, x: prev.x - e.deltaY }, zoom));
        return;
      }
      setPan((prev) => clampPan({ ...prev, y: prev.y - e.deltaY }, zoom));
    };
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, [setZoom, setPan, zoom, clampPan, getMinZoom]);

  // --- Workspace Mouse Down (Panning, Group Drag, Selection Box) ---
  const handleWorkspaceMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (activeTool === "hand" || isSpacePanning || e.button === 1 || e.altKey) {
        e.preventDefault();
        const startX = e.clientX - pan.x;
        const startY = e.clientY - pan.y;
        const handleMove = (me: MouseEvent) => {
          setPan(
            clampPan({ x: me.clientX - startX, y: me.clientY - startY }, zoom)
          );
        };
        const handleUp = () => {
          window.removeEventListener("mousemove", handleMove);
          window.removeEventListener("mouseup", handleUp);
          activeCleanupRef.current = null;
        };
        activeCleanupRef.current = handleUp;
        window.addEventListener("mousemove", handleMove);
        window.addEventListener("mouseup", handleUp);
        return;
      }

      if (e.target === e.currentTarget && selectedImageIds.length > 1) {
        const bounds = getGroupBounds(imagesRef.current, selectedImageIds);
        const el = containerRef.current;
        if (bounds && el) {
          const rect = el.getBoundingClientRect();
          const contentX = (e.clientX - rect.left - pan.x) / zoom;
          const contentY = (e.clientY - rect.top - pan.y) / zoom;
          if (
            contentX >= bounds.minX &&
            contentX <= bounds.maxX &&
            contentY >= bounds.minY &&
            contentY <= bounds.maxY
          ) {
            const startX = e.clientX;
            const startY = e.clientY;
            const startPositions = selectedImageIds.map((id) => {
              const img = imagesRef.current.find((i) => i.id === id);
              return { id, x: img?.x || 0, y: img?.y || 0 };
            });
            const handleMove = (me: MouseEvent) => {
              const dx = (me.clientX - startX) / zoom;
              const dy = (me.clientY - startY) / zoom;
              startPositions.forEach((pos) =>
                updateImage(pos.id, { x: pos.x + dx, y: pos.y + dy })
              );
            };
            const handleUp = () => {
              window.removeEventListener("mousemove", handleMove);
              window.removeEventListener("mouseup", handleUp);
              activeCleanupRef.current = null;
            };
            activeCleanupRef.current = handleUp;
            window.addEventListener("mousemove", handleMove);
            window.addEventListener("mouseup", handleUp);
            return;
          }
        }
      }

      if (e.target === e.currentTarget) {
        const startX = e.clientX;
        const startY = e.clientY;
        let dragged = false;
        setIsSelecting(true);
        setSelectionBox({ x: startX, y: startY, w: 0, h: 0 });

        const handleMove = (me: MouseEvent) => {
          const w = Math.abs(me.clientX - startX);
          const h = Math.abs(me.clientY - startY);
          if (w > DRAG_THRESHOLD || h > DRAG_THRESHOLD) dragged = true;
          setSelectionBox({
            x: Math.min(startX, me.clientX),
            y: Math.min(startY, me.clientY),
            w,
            h,
          });
          if (!dragged) {
            setPreviewSelectionIds([]);
            return;
          }
          const rect = {
            left: Math.min(startX, me.clientX),
            right: Math.max(startX, me.clientX),
            top: Math.min(startY, me.clientY),
            bottom: Math.max(startY, me.clientY),
          };
          const els = document.querySelectorAll("[data-screen-id]");
          const hovering: string[] = [];
          els.forEach((el) => {
            const r = el.getBoundingClientRect();
            if (
              !(
                r.right < rect.left ||
                r.left > rect.right ||
                r.bottom < rect.top ||
                r.top > rect.bottom
              )
            )
              hovering.push(el.getAttribute("data-screen-id")!);
          });
          setPreviewSelectionIds(hovering);
        };

        const handleUp = (me: MouseEvent) => {
          setIsSelecting(false);
          setSelectionBox(null);
          setPreviewSelectionIds([]);
          activeCleanupRef.current = null;
          if (dragged) {
            const rect = {
              left: Math.min(startX, me.clientX),
              right: Math.max(startX, me.clientX),
              top: Math.min(startY, me.clientY),
              bottom: Math.max(startY, me.clientY),
            };
            const els = document.querySelectorAll("[data-screen-id]");
            const final: string[] = [];
            els.forEach((el) => {
              const r = el.getBoundingClientRect();
              if (
                !(
                  r.right < rect.left ||
                  r.left > rect.right ||
                  r.bottom < rect.top ||
                  r.top > rect.bottom
                )
              )
                final.push(el.getAttribute("data-screen-id")!);
            });
            if (final.length > 0) {
              if (me.shiftKey)
                setSelectedImageIds((prev: string[]) => [
                  ...new Set([...prev, ...final]),
                ]);
              else setSelectedImageIds(final);
            } else if (!me.shiftKey) clearSelection();
          } else {
            if (!me.shiftKey) clearSelection();
          }
          window.removeEventListener("mousemove", handleMove);
          window.removeEventListener("mouseup", handleUp);
        };
        
        activeCleanupRef.current = () =>
          handleUp({
            shiftKey: false,
            clientX: startX,
            clientY: startY,
          } as MouseEvent);
        window.addEventListener("mousemove", handleMove);
        window.addEventListener("mouseup", handleUp);
        return;
      }
    },
    [activeTool, isSpacePanning, pan, zoom, selectedImageIds, clampPan, updateImage, setSelectedImageIds, clearSelection]
  );

  // --- Touch Handlers ---
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      e.preventDefault();
      const touch = e.touches[0];
      touchRef.current = {
        zoom,
        center: { x: touch.clientX, y: touch.clientY },
        pan,
        startPoint: { x: touch.clientX, y: touch.clientY },
      };
      return;
    }

    if (e.touches.length === 2) {
      e.preventDefault();
      touchRef.current = {
        dist: getTouchDist(e.touches),
        zoom,
        center: getTouchCenter(e.touches),
        pan,
      };
    }
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchRef.current) return;

    if (e.touches.length === 1 && touchRef.current.startPoint) {
      e.preventDefault();
      const touch = e.touches[0];
      setPan(clampPan({
        x: touchRef.current.pan.x + touch.clientX - touchRef.current.startPoint.x,
        y: touchRef.current.pan.y + touch.clientY - touchRef.current.startPoint.y,
      }, zoom));
      return;
    }

    if (e.touches.length === 2 && touchRef.current.dist) {
      e.preventDefault();
      const rect = containerRef.current?.getBoundingClientRect();
      const center = getTouchCenter(e.touches);
      const startCenter = {
        x: touchRef.current.center.x - (rect?.left ?? 0),
        y: touchRef.current.center.y - (rect?.top ?? 0),
      };
      const transform = getPinchTransform({
        startDistance: touchRef.current.dist,
        distance: getTouchDist(e.touches),
        startZoom: touchRef.current.zoom,
        minZoom: getMinZoom(),
        startCenter,
        center: {
          x: center.x - (rect?.left ?? 0),
          y: center.y - (rect?.top ?? 0),
        },
        startPan: touchRef.current.pan,
      });
      setZoom(transform.zoom);
      setPan(clampPan(transform.pan, transform.zoom));
    }
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length === 0) {
      touchRef.current = null;
      return;
    }

    if (e.touches.length === 1) {
      const touch = e.touches[0];
      touchRef.current = {
        zoom,
        center: { x: touch.clientX, y: touch.clientY },
        pan,
        startPoint: { x: touch.clientX, y: touch.clientY },
      };
    }
  };

  return {
    isSelecting,
    selectionBox,
    previewSelectionIds,
    handleWorkspaceMouseDown,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
  };
}