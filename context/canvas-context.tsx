"use client";

import { fetchRealtimeSubscriptionToken } from "@/app/action/realtime";
import { THEME_LIST, ThemeType } from "@/lib/themes";
import { FrameType } from "@/types/projects";
import { createContext, ReactNode, useCallback, useContext, useEffect, useState, useRef } from "react";
import { useInngestSubscription } from "@inngest/realtime/hooks";

export type LoadingStatusType = "idle" | "running" | "analyzing" | "generating" | "streaming" | "completed";

export type NodeType =
    | "text"
    | "heading"
    | "image"
    | "button"
    | "link"
    | "input"
    | "container"
    | "icon"
    | "list"
    | "listitem"
    | "element";

export interface SelectedElementData {
    frameId: string;
    tagName: string;
    nodeType: NodeType;
    text: string;
    styles: {
        color: string;
        fontSize: string;
        fontStyle: string;
        fontWeight: string;
        fontFamily: string;
        backgroundColor: string;
        boxShadow: string;
        position: string;
        padding: string;
        borderRadius: string;
        textDecoration: string;
        textAlign: string;
        lineHeight: string;
        letterSpacing: string;
        border: string;
        width: string;
        height: string;
        display: string;
        gap: string;
        margin: string;
        flexDirection: string;
        justifyContent: string;
        alignItems: string;
    };
    imageSrc?: string;
    imageAlt?: string;
    objectFit?: string;
    href?: string;
    target?: string;
    buttonType?: string;
    inputType?: string;
    placeholder?: string;
    headingLevel?: string;
}

export interface ActivityLog {
    id: string;
    type: "system" | "user";
    message: string;
    time: Date;
    done: boolean;
    html?: string;
    progress?: number;
    screenName?: string;
    screenId?: string;
}

interface CanvasContextType {
    theme?: ThemeType;
    setTheme: (id: string) => void;
    themes: ThemeType[];
    frames: FrameType[];
    setFrames: (frames: FrameType[]) => void;
    updateFrame: (id: string, data: Partial<FrameType>) => void;
    addFrame: (frame: FrameType) => void;
    selectedFrameId: string | null;
    selectedFrame: FrameType | null;
    setSelectedFrameId: (id: string | null) => void;
    loadingStatus: LoadingStatusType | null;
    editMode: boolean;
    setEditMode: (mode: boolean) => void;
    selectedElementData: SelectedElementData | null;
    setSelectedElementData: (data: SelectedElementData | null) => void;
    streamingFrame: { id: string; name: string; html: string; progress: number } | null;
    activityLogs: ActivityLog[];
    addUserPrompt: (text: string) => void;
    abortGeneration: () => void;
    isGenerating: boolean;
}

const CanvasContext = createContext<CanvasContextType | undefined>(undefined);

export const CanvasProvider = ({
    children,
    initialFrames,
    initialThemeId,
    hasInitialData,
    projectId,
}: {
    children: ReactNode;
    initialFrames: FrameType[];
    initialThemeId?: string;
    hasInitialData: boolean;
    projectId: string | null;
}) => {
    const [themeId, setThemeId] = useState<string>(initialThemeId || THEME_LIST[0].id);
    const [frames, setFrames] = useState<FrameType[]>(initialFrames);
    const [loadingStatus, setLoadingStatus] = useState<LoadingStatusType | null>(hasInitialData ? "idle" : null);
    const [selectedFrameId, setSelectedFrameId] = useState<string | null>(null);
    const [editMode, setEditMode] = useState<boolean>(false);
    const [selectedElementData, setSelectedElementData] = useState<SelectedElementData | null>(null);
    const [streamingFrame, setStreamingFrame] = useState<any>(null);
    const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
    const [isGenerating, setIsGenerating] = useState(false);
    const abortRef = useRef(false);
    const processedEvents = useRef<Set<string>>(new Set());
    const pendingPromptChecked = useRef(false);

    const [prevProjectId, setPrevProjectId] = useState(projectId);
    if (projectId !== prevProjectId) {
        setPrevProjectId(projectId);
        setFrames(initialFrames);
        setThemeId(initialThemeId || THEME_LIST[0].id);
        setSelectedFrameId(null);
        setEditMode(false);
        setSelectedElementData(null);
        setStreamingFrame(null);
        setActivityLogs([]);
        setIsGenerating(false);
        abortRef.current = false;
        processedEvents.current.clear();
        pendingPromptChecked.current = false;
    }

    const theme = THEME_LIST.find((t) => t.id === themeId);
    const selectedFrame = selectedFrameId && frames.length !== 0
        ? frames.find((f) => f.id === selectedFrameId) || null
        : null;

    // Check for pending prompt from landing page
    useEffect(() => {
        if (pendingPromptChecked.current) return;
        pendingPromptChecked.current = true;
        
        const pendingPrompt = sessionStorage.getItem("pendingPrompt");
        if (pendingPrompt) {
            setActivityLogs(prev => [...prev, {
                id: Math.random().toString(36).slice(2),
                type: "user",
                message: pendingPrompt,
                time: new Date(),
                done: true,
            }]);
            sessionStorage.removeItem("pendingPrompt");
        }
    }, []);

    const addLog = useCallback((log: Omit<ActivityLog, "id" | "time">) => {
        setActivityLogs(prev => {
            if (log.screenId && !log.done) {
                const existingIdx = prev.findIndex(l => l.screenId === log.screenId && !l.done);
                if (existingIdx !== -1) {
                    const updated = [...prev];
                    updated[existingIdx] = { ...updated[existingIdx], ...log, time: new Date() };
                    return updated;
                }
            }
            if (log.done && log.screenId) {
                const existingIdx = prev.findIndex(l => l.screenId === log.screenId && !l.done);
                if (existingIdx !== -1) {
                    const updated = [...prev];
                    updated[existingIdx] = { ...updated[existingIdx], ...log, done: true, time: new Date() };
                    return updated;
                }
            }
            return [...prev, { ...log, id: Math.random().toString(36).slice(2), time: new Date() }];
        });
    }, []);

    const addUserPrompt = useCallback((text: string) => {
        setActivityLogs(prev => [...prev, {
            id: Math.random().toString(36).slice(2),
            type: "user",
            message: text,
            time: new Date(),
            done: true,
        }]);
    }, []);

    const abortGeneration = useCallback(() => {
        abortRef.current = true;
        setIsGenerating(false);
        setLoadingStatus("idle");
        setStreamingFrame(null);
        addLog({ type: "system", message: "Generation stopped", done: true });
    }, [addLog]);

    const { freshData } = useInngestSubscription({
        refreshToken: fetchRealtimeSubscriptionToken
    });

    useEffect(() => {
        if (!freshData || freshData.length === 0) return;

        freshData.forEach((mess) => {
            const { data, topic } = mess;
            if (data.projectId !== projectId) return;

            const eventKey = `${topic}-${data.screenId || ""}-${data.status || ""}-${Date.now()}`;
            if (processedEvents.current.has(eventKey)) return;
            processedEvents.current.add(eventKey);
            if (processedEvents.current.size > 100) {
                const first = processedEvents.current.values().next().value;
                processedEvents.current.delete(first || "");
            }

            if (abortRef.current && topic !== "generation.complete") return;

            switch (topic) {
                case "generation.start":
                    abortRef.current = false;
                    setIsGenerating(true);
                    setLoadingStatus("running");
                    addLog({ type: "system", message: "AI is thinking...", done: false });
                    break;
                case "analysis.start":
                    setLoadingStatus("analyzing");
                    addLog({ type: "system", message: "Planning your design...", done: false });
                    break;
                case "analysis.complete":
                    setLoadingStatus("generating");
                    if (!data.isEdit && data.theme) {
                        setThemeId(data.theme);
                    }
                    if (data.screens && data.screens.length > 0) {
                        setFrames((prev) => {
                            const existingIds = new Set(prev.map(f => f.id));
                            const newFrames = data.screens
                                .filter((s: any) => !existingIds.has(s.id))
                                .map((s: any) => ({
                                    id: s.id,
                                    title: s.name,
                                    htmlContent: "",
                                    isLoading: true,
                                }));
                            return [...prev, ...newFrames];
                        });
                        addLog({ type: "system", message: `Planned ${data.screens.length} screens`, done: true });
                    }
                    break;
                case "frame.streaming":
                    setLoadingStatus("streaming");
                    setStreamingFrame({
                        id: data.screenId,
                        name: data.screenName,
                        html: data.html || "",
                        progress: data.progress || 0,
                    });
                    addLog({
                        type: "system",
                        message: `Building ${data.screenName}...`,
                        done: false,
                        html: data.html,
                        progress: data.progress,
                        screenName: data.screenName,
                        screenId: data.screenId,
                    });
                    break;
                case "frame.created":
                    setStreamingFrame(null);
                    if (data.frame) {
                        setFrames((prev) => {
                            const idx = prev.findIndex((f) => f.id === data.screenId);
                            if (idx !== -1) {
                                const updated = [...prev];
                                updated[idx] = data.frame;
                                return updated;
                            }
                            return [...prev, data.frame];
                        });
                        addLog({
                            type: "system",
                            message: `Built ${data.frame.title}`,
                            done: true,
                            screenId: data.screenId,
                            screenName: data.frame.title,
                        });
                    }
                    break;
                case "generation.complete":
                    setIsGenerating(false);
                    setLoadingStatus("completed");
                    setStreamingFrame(null);
                    addLog({ type: "system", message: "All done!", done: true });
                    setTimeout(() => setLoadingStatus("idle"), 1000);
                    break;
                default:
                    break;
            }
        });
    }, [projectId, freshData, addLog]);

    const addFrame = useCallback((frame: FrameType) => {
        setFrames((prev) => [...prev, frame]);
    }, []);

    const updateFrame = useCallback((id: string, data: Partial<FrameType>) => {
        setFrames((prev) =>
            prev.map((frame) => (frame.id === id ? { ...frame, ...data } : frame))
        );
    }, []);

    return (
        <CanvasContext.Provider
            value={{
                theme,
                setTheme: setThemeId,
                themes: THEME_LIST,
                frames,
                setFrames,
                selectedFrameId,
                selectedFrame,
                setSelectedFrameId,
                updateFrame,
                addFrame,
                loadingStatus,
                editMode,
                setEditMode,
                selectedElementData,
                setSelectedElementData,
                streamingFrame,
                activityLogs,
                addUserPrompt,
                abortGeneration,
                isGenerating,
            }}
        >
            {children}
        </CanvasContext.Provider>
    );
};

export const useCanvas = () => {
    const context = useContext(CanvasContext);
    if (!context) {
        throw new Error("useCanvas must be used within a CanvasProvider");
    }
    return context;
};