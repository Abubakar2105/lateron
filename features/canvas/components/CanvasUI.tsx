"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { ScreenImage } from "@/features/canvas/types/screens";
import {
  ZoomIn,
  ZoomOut,
  Hand,
  MousePointer2,
  Code2,
  Download,
  LoaderCircle,
  Trash2,
  X,
  Aperture,
} from "lucide-react";

export function CanvasToolbar({
  selectedImageIds,
  activeTool,
  zoom,
  promptCount,
  promptLimit,
  setActiveTool,
  zoomIn,
  zoomOut,
  resetView,
  handleViewCode,
  handleDownloadPng,
  isDownloadingPng,
  deleteSelected,
  clearSelection,
}: {
  images: ScreenImage[];
  selectedImageIds: string[];
  activeTool: "select" | "hand";
  zoom: number;
  promptCount: number;
  promptLimit: number;
  setActiveTool: (tool: "select" | "hand") => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  handleViewCode: () => void;
  handleDownloadPng: () => void;
  isDownloadingPng: boolean;
  deleteSelected: () => void;
  clearSelection: () => void;
}) {
  const atLimit = promptCount >= promptLimit;
  return (
    <div className="absolute top-3 left-3 right-3 z-30 flex items-start justify-between pointer-events-none sm:top-4 sm:left-4 sm:right-4">

      {/* Floating Selection Action Panel */}
      {selectedImageIds.length > 0 && (
        <div
          className="pointer-events-auto absolute top-0 left-0 max-w-[calc(100vw-1.5rem)] overflow-x-auto flex flex-nowrap items-center gap-1 bg-[#0A0A0A] border border-[#2A2A2A] rounded-xl p-1.5 backdrop-blur-md shadow-2xl sm:left-1/2 sm:max-w-none sm:-translate-x-1/2"
          style={{ animation: "canvas-fade-in 0.15s ease-out" }}
        >
          <span className="shrink-0 whitespace-nowrap text-[10px] text-[#FFB800] font-mono font-semibold px-2.5 tabular-nums uppercase tracking-wider">
            {selectedImageIds.length} Selected
          </span>
          <div className="w-px h-4 bg-[#2A2A2A]" />
          
          <button
            onClick={handleViewCode}
            className="flex shrink-0 whitespace-nowrap items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[#A8A8A8] hover:text-[#FAFAFA] hover:bg-[rgba(255,255,255,0.03)] text-[11px] font-medium transition-colors cursor-pointer"
          >
            <Code2 className="size-3.5" /> View code
          </button>

          <button
            onClick={handleDownloadPng}
            disabled={isDownloadingPng}
            className="flex shrink-0 whitespace-nowrap items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[#A8A8A8] hover:text-[#FAFAFA] hover:bg-[rgba(255,255,255,0.03)] text-[11px] font-medium transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-50"
          >
            {isDownloadingPng ? <LoaderCircle className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
            {isDownloadingPng ? "Preparing PNG" : "Download PNG"}
          </button>

          <button
            onClick={deleteSelected}
            className="flex shrink-0 whitespace-nowrap items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-red-400 hover:bg-red-500/10 text-[11px] font-medium transition-colors cursor-pointer"
          >
            <Trash2 className="size-3.5" /> Delete
          </button>
          
          <div className="w-px h-4 bg-[#2A2A2A]" />
          
          <button
            onClick={clearSelection}
            className="p-1.5 rounded-lg text-[#5C5C5C] hover:bg-[rgba(255,255,255,0.03)] hover:text-[#FAFAFA] transition-colors cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Main Tools Container */}
      <div className="pointer-events-auto ml-auto flex max-w-full flex-col items-end gap-2 sm:flex-row sm:items-center">

        {/* Frame count / project limit */}
        <div
          className="flex h-10 items-center justify-center px-2.5 bg-[#0A0A0A] border border-[#2A2A2A] rounded-xl backdrop-blur-md sm:px-3"
          title={`${promptCount} of ${promptLimit} frames used in this project (edits count too)`}
        >
          <span
            className={cn(
              "text-[10px] font-mono tabular-nums font-semibold uppercase tracking-wider",
              atLimit ? "text-red-400" : promptCount >= promptLimit - 2 ? "text-[#FFB800]" : "text-[#A8A8A8]"
            )}
          >
            {promptCount}/{promptLimit} frames
          </span>
        </div>

        {/* Tool Selectors */}
        <div className="flex flex-col items-center bg-[#0A0A0A] border border-[#2A2A2A] rounded-xl p-1 gap-1 backdrop-blur-md sm:flex-row">
          <button
            onClick={() => setActiveTool("select")}
            className={cn(
              "h-8 w-8 rounded-lg flex items-center justify-center transition-all cursor-pointer",
              activeTool === "select"
                ? "bg-[rgba(255,184,0,0.1)] border border-[rgba(255,184,0,0.2)] text-[#FFB800]"
                : "text-[#5C5C5C] hover:text-[#FAFAFA] border border-transparent"
            )}
            title="Select / Move (V)"
          >
            <MousePointer2 className="size-3.5" />
          </button>
          <button
            onClick={() => setActiveTool("hand")}
            className={cn(
              "h-8 w-8 rounded-lg flex items-center justify-center transition-all cursor-pointer",
              activeTool === "hand"
                ? "bg-[rgba(255,184,0,0.1)] border border-[rgba(255,184,0,0.2)] text-[#FFB800]"
                : "text-[#5C5C5C] hover:text-[#FAFAFA] border border-transparent"
            )}
            title="Pan Canvas (H, or hold Space)"
          >
            <Hand className="size-3.5" />
          </button>
        </div>

        {/* Zoom Controls */}
        <div className="flex flex-col items-center bg-[#0A0A0A] border border-[#2A2A2A] rounded-xl p-1 gap-1 backdrop-blur-md sm:flex-row">
          <button
            onClick={zoomOut}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-[#5C5C5C] hover:text-[#FAFAFA] hover:bg-[rgba(255,255,255,0.03)] transition-all cursor-pointer"
          >
            <ZoomOut className="size-3.5" />
          </button>
          <button
            onClick={resetView}
            title="Reset view"
            className="h-8 min-w-[44px] rounded-lg flex items-center justify-center text-[10px] text-[#A8A8A8] font-mono tabular-nums hover:bg-[rgba(255,255,255,0.03)] transition-all cursor-pointer"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            onClick={zoomIn}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-[#5C5C5C] hover:text-[#FAFAFA] hover:bg-[rgba(255,255,255,0.03)] transition-all cursor-pointer"
          >
            <ZoomIn className="size-3.5" />
          </button>
        </div>

      </div>
    </div>
  );
}

export function EmptyCanvas() {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <div className="text-center w-[280px]">
        <div className="mx-auto mb-5 w-16 h-16 rounded-xl border border-dashed border-[#2A2A2A] flex items-center justify-center bg-[rgba(10,10,10,0.4)]">
          <Aperture className="size-6 text-[#5C5C5C]" />
        </div>
        <p className="text-[#FAFAFA] text-[13.5px] font-medium">
          Nothing here yet
        </p>
        <p className="text-[#A8A8A8] text-[12px] mt-2 leading-[1.5]">
          Describe a screen in the chat and it&apos;ll show up on this canvas
        </p>
      </div>
    </div>
  );
}

export function LoadingGrid() {
  const mockPos = [
    { x: 50, y: 50, w: 420, h: 280 },
    { x: 520, y: 50, w: 280, h: 420 },
    { x: 50, y: 380, w: 350, h: 350 },
  ];
  return (
    <>
      {mockPos.map((size, i) => (
        <div
          key={i}
          className="absolute bg-[#000000] border border-[rgba(255,184,0,0.1)] rounded-2xl overflow-hidden"
          style={{
            left: size.x,
            top: size.y,
            width: size.w,
            height: size.h,
          }}
        >
          <div
            className="absolute inset-0 opacity-40"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, rgba(255,184,0,0.08) 50%, transparent 100%)",
              backgroundSize: "200% 100%",
              animation: "shimmer 2s infinite",
            }}
          />
        </div>
      ))}
    </>
  );
}