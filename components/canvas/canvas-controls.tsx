"use client";

import React from "react";
import { ZoomIn, ZoomOut, Hand, MousePointer } from "lucide-react";
import { cn } from "@/lib/utils";

interface CanvasControlsProps {
    zoomIn: () => void;
    zoomOut: () => void;
    zoomPercent: number;
    toolMode: string;
    setToolMode: (mode: any) => void;
}

const CanvasControls = ({
    zoomIn,
    zoomOut,
    zoomPercent,
    toolMode,
    setToolMode,
}: CanvasControlsProps) => {
    return (
        <div className="flex flex-col items-center gap-2 bg-white rounded-xl shadow-lg border border-gray-200 p-2">
            <button
                onClick={zoomIn}
                className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-gray-100 transition-colors"
                title="Zoom in"
            >
                <ZoomIn className="size-4 text-gray-600" />
            </button>
            
            <span className="text-xs font-medium text-gray-500 min-w-[40px] text-center">
                {zoomPercent}%
            </span>
            
            <button
                onClick={zoomOut}
                className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-gray-100 transition-colors"
                title="Zoom out"
            >
                <ZoomOut className="size-4 text-gray-600" />
            </button>
            
            <div className="w-full h-px bg-gray-200 my-1" />
            
            <button
                onClick={() => setToolMode(toolMode === "HAND" ? "SELECT" : "HAND")}
                className={cn(
                    "flex items-center justify-center w-8 h-8 rounded-lg transition-colors",
                    toolMode === "HAND" ? "bg-indigo-100 text-indigo-600" : "hover:bg-gray-100 text-gray-600"
                )}
                title="Pan tool"
            >
                <Hand className="size-4" />
            </button>
            
            <button
                className={cn(
                    "flex items-center justify-center w-8 h-8 rounded-lg transition-colors",
                    toolMode === "SELECT" ? "bg-indigo-100 text-indigo-600" : "hover:bg-gray-100 text-gray-600"
                )}
                title="Select tool"
            >
                <MousePointer className="size-4" />
            </button>
        </div>
    );
};

export default CanvasControls;