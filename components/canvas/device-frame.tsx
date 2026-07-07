"use client"

import { TOOL_MODE_ENUM, ToolModeType } from "@/constant/canvas";
import { Rnd } from "react-rnd";
import { useCanvas } from "@/context/canvas-context";
import { getHTMLWrapper } from "@/lib/frame-wrapper";
import React, { useEffect, useRef, useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import DeviceFrameToolbar from "./device-frame-toolbar";

type PropsType = {
    html: string;
    title?: string;
    width?: number;
    minHeight?: number | string;
    initialPosition?: { x: number; y: number };
    frameId: string;
    scale?: number;
    toolMode: ToolModeType;
    theme_style?: string;
    onOpenHtmlDialog: () => void;
}

const DeviceFrame = ({
    html,
    title = "Untitled",
    width = 420,
    minHeight = 800,
    initialPosition = { x: 0, y: 0 },
    frameId,
    scale = 1,
    toolMode,
    theme_style,
    onOpenHtmlDialog
}: PropsType) => {
    const {
        selectedFrameId,
        setSelectedFrameId,
        editMode,
        setEditMode,
        setSelectedElementData
    } = useCanvas();

    const [frameSize, setFrameSize] = useState({
        width,
        height: typeof minHeight === "number" ? minHeight : 800
    });

    const iframeRef = useRef<HTMLIFrameElement>(null);
    const isSelected = selectedFrameId === frameId;
    const fullHtml = getHTMLWrapper(html, title, theme_style, frameId);

    useEffect(() => {
        if (iframeRef.current?.contentWindow) {
            iframeRef.current.contentWindow.postMessage(
                { type: "SET_EDIT_MODE", enabled: editMode && isSelected },
                "*"
            );
        }
    }, [editMode, isSelected, frameId]);

    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
            if (event.data?.type === "FRAME_HEIGHT" && event.data.frameId === frameId) {
                setFrameSize((prev) => ({
                    ...prev,
                    height: event.data.height
                }));
            }
            if (event.data?.type === "ELEMENT_SELECTED" && event.data.frameId === frameId) {
                setSelectedElementData(event.data);
            }
        };
        window.addEventListener("message", handleMessage);
        return () => window.removeEventListener("message", handleMessage);
    }, [frameId, setSelectedElementData]);

    const handleClick = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        if (toolMode === TOOL_MODE_ENUM.SELECT) {
            setSelectedFrameId(frameId);
        }
    }, [toolMode, frameId, setSelectedFrameId]);

    const handleDoubleClick = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        if (toolMode === TOOL_MODE_ENUM.SELECT && isSelected) {
            setEditMode(true);
            setSelectedElementData(null);
        }
    }, [toolMode, isSelected, setEditMode, setSelectedElementData]);

    return (
        <Rnd
            default={{
                x: initialPosition.x,
                y: initialPosition.y,
                width,
                height: frameSize.height
            }}
            minWidth={width}
            minHeight={typeof minHeight === "number" ? minHeight : 300}
            size={{
                width: frameSize.width,
                height: frameSize.height
            }}
            disableDragging={toolMode === TOOL_MODE_ENUM.HAND}
            enableResizing={isSelected && toolMode !== TOOL_MODE_ENUM.HAND && !editMode}
            scale={scale}
            onClick={handleClick}
            onDoubleClick={handleDoubleClick}
            resizeHandleComponent={{
                topLeft: isSelected && !editMode ? <Handle /> : undefined,
                topRight: isSelected && !editMode ? <Handle /> : undefined,
                bottomLeft: isSelected && !editMode ? <Handle /> : undefined,
                bottomRight: isSelected && !editMode ? <Handle /> : undefined
            }}
            resizeHandleStyles={{
                top: { cursor: "ns-resize" },
                bottom: { cursor: "ns-resize" },
                left: { cursor: "ew-resize" },
                right: { cursor: "ew-resize" }
            }}
            onResize={(_e, _direction, ref) => {
                setFrameSize({
                    width: parseInt(ref.style.width),
                    height: parseInt(ref.style.height)
                });
            }}
            className={cn(
                "relative z-10 transition-all duration-200",
                isSelected && toolMode !== TOOL_MODE_ENUM.HAND && !editMode &&
                "ring-2 ring-blue-400 ring-offset-2 ring-offset-[#2b2828]",
                toolMode === TOOL_MODE_ENUM.HAND ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
                editMode && isSelected && "ring-2 ring-indigo-500 ring-offset-2 ring-offset-[#2b2828]"
            )}
        >
            <div className="w-full h-full">
                <DeviceFrameToolbar
                    title={title}
                    isSelected={isSelected && toolMode !== TOOL_MODE_ENUM.HAND}
                    disabled={false}
                    isDownloading={false}
                    onDownloadPng={() => { }}
                />
                <div className={cn(
                    "relative w-full h-auto shadow-sm rounded-[36px] overflow-hidden transition-all duration-200 bg-white",
                    isSelected && toolMode !== TOOL_MODE_ENUM.HAND && !editMode && "rounded-none",
                    editMode && isSelected && "rounded-none"
                )}>
                    <iframe
                        ref={iframeRef}
                        srcDoc={fullHtml}
                        title={title}
                        sandbox="allow-scripts allow-same-origin"
                        style={{
                            width: "100%",
                            minHeight: typeof minHeight === "number" ? `${minHeight}px` : "800px",
                            height: `${frameSize.height}px`,
                            border: "none",
                            pointerEvents: editMode && isSelected ? "auto" : "none",
                            display: "block",
                            background: "white"
                        }}
                    />
                </div>

                {editMode && isSelected && (
                    <div className="absolute top-2 right-2 z-30 flex items-center gap-1.5 rounded-full bg-indigo-500 px-3 py-1 text-[10px] font-semibold text-white shadow-lg">
                        <span className="relative flex h-2 w-2">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
                        </span>
                        Editing
                    </div>
                )}
            </div>
        </Rnd>
    );
};

const Handle = () => (
    <div className="z-30 h-3 w-3 rounded-full bg-white border-2 border-blue-500 shadow-md" />
);

export default DeviceFrame;