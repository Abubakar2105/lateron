"use client";

import { LoadingStatusType, useCanvas } from "@/context/canvas-context";
import { cn } from "@/lib/utils";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { Spinner } from "../ui/spinner";
import CanvasFloatingToolbar from "./canvas-floating-toolbar";
import CanvasControls from "./canvas-controls";
import DeviceFrame from "./device-frame";
import DeviceFrameSkeleton from "./device-frame-skeleton";
import HtmlDialog from "./html-dialog";
import CanvasBottomPromptBar from "./CanvasBottomPromptBar";
import EditPropertyPanel from "./edit-property-panel";
import { useCanvasGestures } from "./use-canvas-gesture";
import { Bot, Clock, CheckCircle, Loader2, Sparkles, Square } from "lucide-react";

const Canvas = ({
    projectId,
    isPending,
    projectName,
}: {
    projectId: string;
    isPending: boolean;
    projectName: string | null;
}) => {
    const {
        theme,
        frames,
        loadingStatus,
        selectedFrame,
        setSelectedFrameId,
        editMode,
        setEditMode,
        setSelectedElementData,
        streamingFrame,
        activityLogs,
        abortGeneration,
        isGenerating,
    } = useCanvas();

    const [openHtmlDialog, setOpenHtmlDialog] = useState(false);
    const logsEndRef = useRef<HTMLDivElement>(null);

    const { containerRef, pan, scale, setScale } = useCanvasGestures();

    const zoomPercent = Math.round(scale * 100);
    const currentStatus = isPending ? "fetching" : loadingStatus !== "idle" ? loadingStatus : null;
    const onOpenHtmlDialog = () => setOpenHtmlDialog(true);

    const handleEmptyAreaClick = useCallback((e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
            setSelectedFrameId(null);
            setSelectedElementData(null);
            setEditMode(false);
        }
    }, [setSelectedFrameId, setSelectedElementData, setEditMode]);

    useEffect(() => {
        logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [activityLogs]);

    useEffect(() => {
        const handleWindowMessage = (e: MessageEvent) => {
            if (e.data?.type === "ELEMENT_SELECTED") {
                setSelectedElementData(e.data);
            }
        };
        window.addEventListener("message", handleWindowMessage);
        return () => window.removeEventListener("message", handleWindowMessage);
    }, [setSelectedElementData]);

    const zoomIn = () => setScale(s => Math.min(s + 0.1, 3));
    const zoomOut = () => setScale(s => Math.max(s - 0.1, 0.1));

    return (
        <div className="relative w-full h-full overflow-hidden flex bg-[#2b2828]">
            {/* LEFT SIDEBAR: AI Activity Only */}
            <div className="w-[280px] h-full flex flex-col border-r border-gray-800 bg-[#1a1818] z-40 shrink-0">
                <div className="px-4 py-3 border-b border-gray-800 shrink-0">
                    <div className="flex items-center gap-2">
                        <Bot className="size-4 text-indigo-400" />
                        <span className="text-sm font-semibold text-gray-200">Activity</span>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-0">
                    {activityLogs.length === 0 ? (
                        <div className="text-center py-8">
                            <Sparkles className="size-8 text-gray-600 mx-auto mb-2" />
                            <p className="text-xs text-gray-500">No activity yet. Start building!</p>
                        </div>
                    ) : (
                        activityLogs.map((log) => (
                            <div key={log.id} className={cn(
                                "flex items-start gap-2.5 p-3 rounded-xl bg-gray-900/50 border border-gray-800/50",
                                log.type === "user" && "bg-indigo-500/10 border-indigo-500/20"
                            )}>
                                {log.type === "user" ? (
                                    <div className="w-5 h-5 rounded-full bg-indigo-500/20 flex items-center justify-center shrink-0 mt-0.5">
                                        <span className="text-[10px] font-bold text-indigo-400">You</span>
                                    </div>
                                ) : log.done ? (
                                    <CheckCircle className="size-4 text-emerald-400 shrink-0 mt-0.5" />
                                ) : (
                                    <Loader2 className="size-4 text-amber-400 shrink-0 mt-0.5 animate-spin" />
                                )}

                                <div className="flex-1 min-w-0">
                                    <p className="text-xs text-gray-300 leading-relaxed">
                                        {log.message}
                                    </p>

                                    {/* Live preview thumbnail for building screens */}
                                    {log.html && !log.done && log.progress && log.progress < 1 && (
                                        <div className="mt-2 relative rounded-lg overflow-hidden border border-gray-700 bg-white">
                                            <div className="w-full h-20 overflow-hidden relative">
                                                <div
                                                    className="absolute origin-top-left scale-[0.15] w-[800px]"
                                                    style={{ transform: 'scale(0.15)', transformOrigin: 'top left' }}
                                                    dangerouslySetInnerHTML={{ __html: log.html }}
                                                />
                                            </div>
                                            <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-800">
                                                <div
                                                    className="h-full bg-indigo-500 transition-all duration-300"
                                                    style={{ width: `${(log.progress || 0) * 100}%` }}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    <span className="text-[10px] text-gray-600 flex items-center gap-1 mt-1">
                                        <Clock className="size-2.5" />
                                        {log.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                            </div>
                        ))
                    )}
                    <div ref={logsEndRef} />
                </div>
            </div>

            {/* MAIN CANVAS AREA */}
            <div className="relative flex-1 h-full overflow-hidden min-w-0">
                <div
                    ref={containerRef}
                    className="absolute inset-0 w-full h-full overflow-hidden select-none touch-none"
                    onClick={handleEmptyAreaClick}
                >
                    <div className="relative z-20">
                        <CanvasFloatingToolbar
                            projectId={projectId}
                            onOpenHtmlDialog={onOpenHtmlDialog}
                        />
                    </div>

                    {currentStatus && (
                        <CanvasLoader 
                            status={currentStatus} 
                            onStop={isGenerating ? abortGeneration : undefined}
                        />
                    )}

                    {/* Transformed Workspace */}
                    <div
                        className="absolute inset-0 w-full h-full p-3 origin-top-left"
                        style={{
                            backgroundImage: "radial-gradient(circle, #444 1px, transparent 1px)",
                            backgroundSize: "20px 20px",
                            transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
                        }}
                        onClick={handleEmptyAreaClick}
                    >
                        <div
                            className="w-full h-full"
                            onClick={(e) => {
                                if (e.target !== e.currentTarget) return;
                                handleEmptyAreaClick(e);
                            }}
                        >
                            {frames?.map((frame, index: number) => {
                                const x = 100 + index * 480;
                                const y = 100;
                                const isThisStreaming = streamingFrame?.id === frame.id;

                                // Don't render skeleton if we have real frame data
                                if (frame.isLoading && !isThisStreaming && !frame.htmlContent) {
                                    return (
                                        <DeviceFrameSkeleton
                                            key={frame.id}
                                            style={{ transform: `translate(${x}px, ${y}px)` }}
                                        />
                                    );
                                }

                                if (isThisStreaming && streamingFrame) {
                                    return (
                                        <div
                                            key={frame.id}
                                            className="absolute"
                                            style={{
                                                transform: `translate(${x}px, ${y}px)`,
                                                width: 420,
                                                height: 800,
                                            }}
                                        >
                                            <div className="w-full h-full bg-white rounded-[36px] shadow-lg overflow-hidden relative">
                                                <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 bg-indigo-500 text-white px-3 py-1.5 rounded-full text-xs font-medium shadow-lg">
                                                    <Loader2 className="size-3 animate-spin" />
                                                    Building {streamingFrame.name}...
                                                </div>

                                                {streamingFrame.html ? (
                                                    <div
                                                        className="w-full h-full overflow-hidden"
                                                        dangerouslySetInnerHTML={{ __html: streamingFrame.html }}
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center">
                                                        <div className="flex flex-col items-center gap-3">
                                                            <div className="w-8 h-8 border-3 border-indigo-200 border-t-indigo-500 rounded-full animate-spin" />
                                                            <p className="text-sm text-gray-400">Starting...</p>
                                                        </div>
                                                    </div>
                                                )}

                                                <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-100">
                                                    <div
                                                        className="h-full bg-indigo-500 transition-all duration-300"
                                                        style={{ width: `${(streamingFrame.progress || 0) * 100}%` }}
                                                    />
                                                </div>

                                                <div className="absolute bottom-4 right-4 flex items-center gap-1.5 bg-gray-900/80 text-white px-2 py-1 rounded text-[10px] font-mono">
                                                    AI writing
                                                    <span className="w-1 h-3 bg-indigo-400 animate-pulse" />
                                                </div>
                                            </div>
                                        </div>
                                    );
                                }

                                // Render actual frame
                                return (
                                    <DeviceFrame
                                        key={frame.id}
                                        frameId={frame.id}
                                        title={frame.title}
                                        html={frame.htmlContent}
                                        scale={scale}
                                        initialPosition={{ x, y }}
                                        toolMode="SELECT"
                                        theme_style={theme?.style}
                                        onOpenHtmlDialog={onOpenHtmlDialog}
                                    />
                                );
                            })}
                        </div>
                    </div>

                    {/* RIGHT SIDE: Canvas Controls */}
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 z-30">
                        <CanvasControls
                            zoomIn={zoomIn}
                            zoomOut={zoomOut}
                            zoomPercent={zoomPercent}
                            toolMode="SELECT"
                            setToolMode={() => { }}
                        />
                    </div>

                    <CanvasBottomPromptBar projectId={projectId} />
                </div>
            </div>

            {/* RIGHT SIDEBAR: Edit Panel */}
            {editMode && selectedFrame && (
                <div className="shrink-0">
                    <EditPropertyPanel />
                </div>
            )}

            <HtmlDialog
                html={selectedFrame?.htmlContent || ""}
                theme_style={theme?.style}
                open={openHtmlDialog}
                onOpenChange={setOpenHtmlDialog}
            />
        </div>
    );
};

function CanvasLoader({ status, onStop }: { status?: LoadingStatusType | "fetching"; onStop?: () => void }) {
    return (
        <div
            className={cn(
                "absolute top-4 left-1/2 -translate-x-1/2 min-w-40 max-w-full px-4 pt-1.5 pb-2 rounded-br-xl rounded-bl-xl shadow-md flex items-center space-x-2 z-30",
                status === "fetching" && "bg-gray-500 text-white",
                status === "running" && "bg-amber-500 text-white",
                status === "analyzing" && "bg-blue-500 text-white",
                status === "generating" && "bg-purple-500 text-white",
                status === "streaming" && "bg-indigo-500 text-white"
            )}
        >
            <Spinner className="w-4 h-4 stroke-3!" />
            <span className="text-sm font-semibold capitalize">
                {status === "fetching" ? "Loading Project" : status}
            </span>
            {onStop && (
                <button
                    onClick={onStop}
                    className="ml-2 flex items-center gap-1 bg-white/20 hover:bg-white/30 rounded px-2 py-0.5 text-xs transition-colors"
                    title="Stop generation"
                >
                    <Square className="size-3 fill-current" />
                    Stop
                </button>
            )}
        </div>
    );
}

export default Canvas;