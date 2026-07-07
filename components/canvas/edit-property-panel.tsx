"use client";

import React, { useState, useEffect } from "react";
import { useCanvas } from "@/context/canvas-context";
import {
    Type,
    PaintBucket,
    Bold,
    Italic,
    Image as ImageIcon,
    X,
    Check,
    Palette,
    Layout,
    Search,
    Link as LinkIcon,
    MousePointer,
    Type as TypeIcon,
    Heading as HeadingIcon,
    Box,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NODE_TYPE_ICONS: Record<string, React.ElementType> = {
    text: TypeIcon,
    heading: HeadingIcon,
    image: ImageIcon,
    button: MousePointer,
    link: LinkIcon,
    input: Search,
    container: Layout,
    icon: Box,
    element: Box,
};

const NODE_TYPE_LABELS: Record<string, string> = {
    text: "Text",
    heading: "Heading",
    image: "Image",
    button: "Button",
    link: "Link",
    input: "Search",
    container: "Container",
    icon: "Icon",
    element: "Element",
};

const EditPropertyPanel = () => {
    const {
        selectedFrame,
        selectedElementData,
        setSelectedElementData,
        setEditMode,
    } = useCanvas();

    const [content, setContent] = useState("");
    const [textColor, setTextColor] = useState("#000000");
    const [bgColor, setBgColor] = useState("transparent");
    const [isBold, setIsBold] = useState(false);
    const [isItalic, setIsItalic] = useState(false);
    const [imageSrc, setImageSrc] = useState("");
    const [lastElementKey, setLastElementKey] = useState<string | null>(null);

    useEffect(() => {
        if (!selectedElementData) return;

        const key = `${selectedElementData.frameId}-${selectedElementData.tagName}-${selectedElementData.text?.slice(0, 30)}`;
        if (key === lastElementKey) return;
        setLastElementKey(key);

        const styles = selectedElementData.styles || {};

        setContent(selectedElementData.text || "");

        const color = styles.color || "#000000";
        setTextColor(rgbToHex(color) || color);

        const bg = styles.backgroundColor || "transparent";
        setBgColor(bg === "rgba(0, 0, 0, 0)" ? "transparent" : (rgbToHex(bg) || bg));

        const weight = styles.fontWeight || "400";
        setIsBold(weight === "700" || weight === "bold" || parseInt(weight) >= 700);
        setIsItalic(styles.fontStyle === "italic");

        setImageSrc(selectedElementData.imageSrc || "");
    }, [selectedElementData, lastElementKey]);

    if (!selectedFrame) return null;

    const nodeType = selectedElementData?.nodeType || "element";
    const NodeIcon = NODE_TYPE_ICONS[nodeType] || Box;
    const nodeLabel = NODE_TYPE_LABELS[nodeType] || "Element";

    const handleClose = () => {
        setEditMode(false);
        setSelectedElementData(null);
    };

    const handleApply = () => {
        if (!selectedElementData || !selectedFrame) return;

        const updates: Record<string, string> = {};
        if (textColor) updates.color = textColor;
        if (bgColor) updates.backgroundColor = bgColor === "transparent" ? "transparent" : bgColor;
        updates.fontWeight = isBold ? "700" : "400";
        updates.fontStyle = isItalic ? "italic" : "normal";

        const nodeUpdates: Record<string, string> = {};
        if (nodeType === "image" && imageSrc) nodeUpdates.imageSrc = imageSrc;
        if (nodeType === "image" && content) nodeUpdates.imageAlt = content;

        const iframes = document.querySelectorAll("iframe");
        iframes.forEach((iframe) => {
            iframe.contentWindow?.postMessage(
                {
                    type: "UPDATE_ELEMENT_STYLES",
                    frameId: selectedFrame.id,
                    updates,
                    nodeUpdates: Object.keys(nodeUpdates).length > 0 ? nodeUpdates : undefined,
                    textContent: content !== (selectedElementData.text || "") ? content : undefined,
                },
                "*"
            );
        });

        setSelectedElementData(null);
    };

    const handleCancel = () => {
        setSelectedElementData(null);
        const iframes = document.querySelectorAll("iframe");
        iframes.forEach((iframe) => {
            iframe.contentWindow?.postMessage(
                { type: "CLEAR_SELECTION", frameId: selectedFrame.id },
                "*"
            );
        });
    };

    return (
        <div className="w-[280px] h-full border-l border-gray-200 bg-white flex flex-col z-30 select-none animate-in slide-in-from-right duration-200">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <div className="flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-md bg-gray-100">
                        <Palette className="size-3.5 text-gray-600" />
                    </div>
                    <span className="text-sm font-semibold text-gray-900">Style</span>
                </div>
                <button
                    onClick={handleClose}
                    className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-gray-100 transition-colors"
                >
                    <X className="size-4 text-gray-400" />
                </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
                {!selectedElementData ? (
                    <div className="flex flex-col items-center justify-center h-64 px-6 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-50 mb-3">
                            <MousePointer className="size-5 text-gray-300" />
                        </div>
                        <p className="text-sm text-gray-400">Click anything on the screen to edit it</p>
                    </div>
                ) : (
                    <div className="p-4 space-y-5">
                        {/* What you're editing */}
                        <div className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2.5">
                            <NodeIcon className="size-4 text-indigo-500" />
                            <span className="text-sm font-medium text-gray-700">{nodeLabel}</span>
                        </div>

                        {/* Text Content */}
                        {nodeType !== "image" && (
                            <div className="space-y-2">
                                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                                    <Type className="size-3.5" />
                                    {nodeType === "input" ? "Placeholder" : "Text"}
                                </label>
                                {nodeType === "input" ? (
                                    <input
                                        type="text"
                                        value={content}
                                        onChange={(e) => setContent(e.target.value)}
                                        className="w-full text-sm bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-gray-900 focus:outline-none focus:border-gray-400 transition-all"
                                        placeholder="Search placeholder..."
                                    />
                                ) : (
                                    <textarea
                                        rows={2}
                                        value={content}
                                        onChange={(e) => setContent(e.target.value)}
                                        className="w-full text-sm bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-gray-900 resize-none focus:outline-none focus:border-gray-400 transition-all"
                                        placeholder="Type your text..."
                                    />
                                )}
                            </div>
                        )}

                        {/* Image Source */}
                        {nodeType === "image" && (
                            <div className="space-y-2">
                                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                                    <ImageIcon className="size-3.5" /> Image
                                </label>
                                <input
                                    type="text"
                                    value={imageSrc}
                                    onChange={(e) => setImageSrc(e.target.value)}
                                    className="w-full text-sm bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-gray-900 focus:outline-none focus:border-gray-400 transition-all"
                                    placeholder="Paste image link..."
                                />
                                {content && (
                                    <input
                                        type="text"
                                        value={content}
                                        onChange={(e) => setContent(e.target.value)}
                                        className="w-full text-sm bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-gray-900 focus:outline-none focus:border-gray-400 transition-all"
                                        placeholder="Describe this image..."
                                    />
                                )}
                            </div>
                        )}

                        {/* Bold / Italic */}
                        {nodeType !== "image" && nodeType !== "icon" && nodeType !== "input" && (
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setIsBold(!isBold)}
                                    className={cn(
                                        "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all border",
                                        isBold
                                            ? "bg-gray-900 text-white border-gray-900"
                                            : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
                                    )}
                                >
                                    <Bold className="size-4" /> Bold
                                </button>
                                <button
                                    onClick={() => setIsItalic(!isItalic)}
                                    className={cn(
                                        "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all border",
                                        isItalic
                                            ? "bg-gray-900 text-white border-gray-900"
                                            : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
                                    )}
                                >
                                    <Italic className="size-4" /> Italic
                                </button>
                            </div>
                        )}

                        {/* Colors */}
                        <div className="space-y-3 pt-2 border-t border-gray-100">
                            <label className="text-xs font-medium text-gray-500">Colors</label>

                            <div className="flex items-center gap-3">
                                <div className="relative h-10 w-10 rounded-xl overflow-hidden border border-gray-200 shadow-sm shrink-0">
                                    <input
                                        type="color"
                                        value={textColor.startsWith("#") ? textColor : "#000000"}
                                        onChange={(e) => setTextColor(e.target.value)}
                                        className="absolute -top-2 -left-2 h-14 w-14 cursor-pointer border-0 p-0"
                                    />
                                </div>
                                <div className="flex-1">
                                    <span className="text-xs text-gray-400 block">Text</span>
                                    <span className="text-sm font-mono text-gray-700 uppercase">{textColor}</span>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <div className="relative h-10 w-10 rounded-xl overflow-hidden border border-gray-200 shadow-sm shrink-0">
                                    <input
                                        type="color"
                                        value={bgColor === "transparent" ? "#ffffff" : (bgColor.startsWith("#") ? bgColor : "#000000")}
                                        onChange={(e) => setBgColor(e.target.value)}
                                        className="absolute -top-2 -left-2 h-14 w-14 cursor-pointer border-0 p-0"
                                    />
                                </div>
                                <div className="flex-1">
                                    <span className="text-xs text-gray-400 block">Background</span>
                                    <span className="text-sm font-mono text-gray-700 uppercase">{bgColor}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Footer */}
            {selectedElementData && (
                <div className="p-4 border-t border-gray-100 bg-gray-50/50">
                    <div className="flex gap-2">
                        <button
                            onClick={handleCancel}
                            className="flex-1 py-2.5 bg-white border border-gray-200 text-gray-700 font-medium rounded-xl text-sm hover:bg-gray-50 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleApply}
                            className="flex-1 py-2.5 bg-gray-900 text-white font-medium rounded-xl text-sm hover:bg-gray-800 transition-colors flex items-center justify-center gap-1.5"
                        >
                            <Check className="size-4" />
                            Apply
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

function rgbToHex(rgbStr: string): string | null {
    if (!rgbStr || rgbStr.startsWith("#")) return rgbStr;
    const matches = rgbStr.match(/\d+(\.\d+)?/g);
    if (!matches || matches.length < 3) return null;
    const r = Math.round(parseFloat(matches[0]));
    const g = Math.round(parseFloat(matches[1]));
    const b = Math.round(parseFloat(matches[2]));
    return "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("");
}

export default EditPropertyPanel;