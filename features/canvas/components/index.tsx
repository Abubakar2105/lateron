"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { cn } from "@/lib/utils";
import {
  useCanvasImages,
  useCanvasSelection,
  useCanvasViewport,
  useCanvasChat,
} from "@/features/canvas/context/canvas-context";
import { ScreenImage } from "@/features/canvas/types/screens";
import ChatPanel from "./chat-panel";
import DesignScreen from "./DesignScreen";
import GroupSelectionBox from "./GroupSelectionBox";
import ImagePreview from "./ImagePreview";
import { CanvasToolbar, EmptyCanvas, LoadingGrid } from "./CanvasUI";
import { useCanvasInteractions } from "@/features/canvas/hooks/use-canvas-interactions";
import { useCanvasThumbnail } from "@/features/canvas/hooks/use-canvas-thumbnail";
import { downloadImage } from "@/features/canvas/lib/download";

// ─── Canvas ────────────────────────────────────────────────────────────────

const Canvas = ({
  projectId,
  isPending,
  hasThumbnail,
}: {
  projectId: string;
  isPending: boolean;
  hasThumbnail: boolean;
}) => {
  // Use granular selectors so this component only re-renders for what it cares about
  const { images, updateImage } = useCanvasImages();
  const {
    selectedImageIds,
    setSelectedImageIds,
    toggleImageSelection,
    clearSelection,
    deleteSelected,
  } = useCanvasSelection();
  const { zoom, zoomIn, zoomOut, resetView, pan } = useCanvasViewport();
  const { addMessage, promptCount, promptLimit, loadingStatus } = useCanvasChat();

  const [previewImage, setPreviewImage] = useState<ScreenImage | null>(null);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [activeTool, setActiveTool] = useState<"select" | "hand">("select");
  const [isSpacePanning, setIsSpacePanning] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const imagesRef = useRef(images);
  useEffect(() => { imagesRef.current = images; }, [images]);
  // Kept in a ref so DesignScreen's drag handler can read the current selection
  // without taking the array as a reactive prop (which would bust its memo on
  // every selection change and re-render all N frames).
  const selectedIdsRef = useRef(selectedImageIds);
  useEffect(() => { selectedIdsRef.current = selectedImageIds; }, [selectedImageIds]);

  const {
    isSelecting,
    selectionBox,
    previewSelectionIds,
    handleWorkspaceMouseDown,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
  } = useCanvasInteractions(
    containerRef,
    imagesRef,
    activeTool,
    isSpacePanning,
    setActiveTool,
    setIsSpacePanning
  );

  // Memoised so the filter doesn't re-run on every keystroke / pan / zoom
  const doneImages = useMemo(
    () => images.filter((img) => img.status === "done"),
    [images]
  );

  // One-time dashboard preview: once the canvas has content and generation has
  // settled, snapshot the visible viewport and upload it. Fire-and-forget.
  useCanvasThumbnail({
    projectId,
    containerRef,
    loadingStatus: loadingStatus ?? "idle",
    hasImages: doneImages.length > 0,
    initialHasThumbnail: hasThumbnail,
  });

  const handleSelect = useCallback(
    (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      toggleImageSelection(id, e.shiftKey);
    },
    [toggleImageSelection]
  );

  const handleSelectOnly = useCallback(
    (id: string) => setSelectedImageIds([id]),
    [setSelectedImageIds]
  );

  const handleBulkDownload = useCallback(async () => {
    const targets = selectedImageIds
      .map((id) => imagesRef.current.find((i) => i.id === id))
      .filter((img): img is ScreenImage => !!img?.imageUrl);
    if (targets.length === 0) return;

    // Sequential, not parallel: browsers throttle/deduplicate a burst of
    // programmatic downloads fired in the same tick, so several would silently
    // never save. Awaiting each keeps every file distinct.
    let failed = 0;
    for (const img of targets) {
      try {
        await downloadImage(img.imageUrl!, img.name);
      } catch {
        failed++;
      }
    }
    if (failed > 0) {
      addMessage({
        role: "assistant",
        content: `Couldn't export ${failed} of ${targets.length} design${targets.length > 1 ? "s" : ""}. Please try again.`,
        isError: true,
      });
    }
  }, [selectedImageIds, addMessage]);

  // Stable identity (empty deps): reads the latest frames from imagesRef instead
  // of closing over `doneImages`, which changes on every image mutation. A
  // changing identity here would be passed to every memo(DesignScreen) and
  // re-render all N frames on each drag mousemove — defeating the memo.
  const openPreview = useCallback((image: ScreenImage) => {
    const done = imagesRef.current.filter((img) => img.status === "done");
    const idx = done.findIndex((i) => i.id === image.id);
    setPreviewIndex(idx >= 0 ? idx : 0);
    setPreviewImage(image);
  }, []);

  const navigatePreview = useCallback(
    (dir: "prev" | "next") => {
      setPreviewIndex((prev) => {
        const next = dir === "next" ? prev + 1 : prev - 1;
        const clamped = Math.max(0, Math.min(next, doneImages.length - 1));
        setPreviewImage(doneImages[clamped]);
        return clamped;
      });
    },
    [doneImages]
  );

  const handleClosePreview = useCallback(() => setPreviewImage(null), []);

  const handleDownloadPreview = useCallback(async () => {
    if (!previewImage?.imageUrl) return;
    try {
      await downloadImage(previewImage.imageUrl, previewImage.name);
    } catch {
      addMessage({
        role: "assistant",
        content: "Couldn't export this design. Please try again.",
        isError: true,
      });
    }
  }, [previewImage, addMessage]);

  return (
    <div className="relative w-full h-full overflow-hidden flex bg-[#09090B] text-[#E4E4E7] antialiased">
      {/* ChatPanel reads projectName from context — no prop needed */}
      <ChatPanel projectId={projectId} />

      {/* Main canvas area */}
      <div className="relative flex-1 h-full overflow-hidden min-w-0 bg-[#09090B]">

        {/* Dot grid */}
        <div
          className="absolute inset-0 z-0 pointer-events-none opacity-[0.15]"
          style={{
            backgroundImage: "radial-gradient(circle, #71717A 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        />

        <CanvasToolbar
          images={images}
          selectedImageIds={selectedImageIds}
          activeTool={activeTool}
          zoom={zoom}
          promptCount={promptCount}
          promptLimit={promptLimit}
          setActiveTool={setActiveTool}
          zoomIn={zoomIn}
          zoomOut={zoomOut}
          resetView={resetView}
          handleBulkDownload={handleBulkDownload}
          deleteSelected={deleteSelected}
          clearSelection={clearSelection}
        />

        <div
          ref={containerRef}
          className={cn(
            "absolute inset-0 w-full h-full overflow-hidden z-10",
            activeTool === "hand" || isSpacePanning
              ? "cursor-grab active:cursor-grabbing"
              : "cursor-crosshair"
          )}
          style={{ touchAction: "none" }}
          onMouseDown={handleWorkspaceMouseDown}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div
            className="absolute origin-top-left"
            style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
          >
            {isPending ? (
              <LoadingGrid />
            ) : images.length === 0 ? (
              <EmptyCanvas />
            ) : (
              images.map((image) => (
                <DesignScreen
                  key={image.id}
                  image={image}
                  zoom={zoom}
                  activeTool={activeTool}
                  isSpacePanning={isSpacePanning}
                  allImagesRef={imagesRef}
                  isSelected={selectedImageIds.includes(image.id)}
                  isSoleSelection={selectedImageIds.length <= 1}
                  isPreviewHover={isSelecting && previewSelectionIds.includes(image.id)}
                  selectedIdsRef={selectedIdsRef}
                  onSelect={handleSelect}
                  onSelectOnly={handleSelectOnly}
                  onPreview={openPreview}
                  onUpdate={updateImage}
                />
              ))
            )}

            {selectedImageIds.length > 1 && (
              <GroupSelectionBox
                images={images}
                selectedImageIds={selectedImageIds}
                zoom={zoom}
                onUpdate={updateImage}
              />
            )}
          </div>

          {isSelecting && selectionBox && (
            <div
              className="fixed bg-amber-500/5 border border-amber-500/40 rounded-sm pointer-events-none z-50"
              style={{
                left: selectionBox.x,
                top: selectionBox.y,
                width: selectionBox.w,
                height: selectionBox.h,
              }}
            />
          )}
        </div>
      </div>

      {previewImage && (
        <ImagePreview
          image={previewImage}
          totalCount={doneImages.length}
          currentIndex={previewIndex}
          onClose={handleClosePreview}
          onNavigate={navigatePreview}
          onDownload={handleDownloadPreview}
        />
      )}
    </div>
  );
};

export default Canvas;