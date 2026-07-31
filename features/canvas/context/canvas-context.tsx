"use client";

import { ScreenImage, ChatMessage, GenerationStatus } from "@/features/canvas/types/screens";
import { DEFAULT_DESIGN_MODEL } from "@/lib/prompt";
import type { DbUser } from "@/features/user/api/use-user";
import { getCanvasPosition } from "@/features/canvas/lib/frames";
import { getStreamedViewport } from "@/features/canvas/lib/canvas-util";
import { useGetProjectMessages } from "@/features/project/api/use-project-id";
import { stopGeneration, useActiveGeneration, useGenerateDesign } from "@/features/canvas/api/use-generate";
import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
  useRef,
  useMemo,
  Dispatch,
  SetStateAction,
} from "react";

export type LoadingStatusType = "idle" | "thinking" | "generating" | "completed" | "error";

export interface CreditError {
  type: "NO_PLAN" | "INSUFFICIENT_CREDITS";
  message: string;
  balance: number;
}

export type GenerationFailure = "SERVICE_UNAVAILABLE";

// Matches MAX_USER_MESSAGES_PER_PROJECT in chat-history.ts. Counts every
// generate AND edit (both write a user message), so it caps total operations
// per project — surfaced in the UI as "N/10 frames".
const PROMPT_LIMIT = 10;

interface MetaValue {
  projectName: string | null;
  onCreditUpdate?: (creditInfo: Partial<DbUser>) => void;
}

interface ViewportValue {
  zoom: number;
  zoomIn: () => void;
  zoomOut: () => void;
  setZoom: (zoom: number | ((prev: number) => number)) => void;
  resetView: () => void;
  pan: { x: number; y: number };
  setPan: (pan: { x: number; y: number } | ((prev: { x: number; y: number }) => { x: number; y: number })) => void;
}

interface SelectionValue {
  selectedImageIds: string[];
  setSelectedImageIds: Dispatch<SetStateAction<string[]>>;
  toggleImageSelection: (id: string, multi?: boolean) => void;
  clearSelection: () => void;
  deleteSelected: () => void;
}

interface ImagesValue {
  images: ScreenImage[];
  addImage: (image: ScreenImage) => void;
  updateImage: (id: string, data: Partial<ScreenImage>) => void;
  deleteImage: (id: string) => void;
  generateDesign: (prompt: string, editFrameId?: string) => Promise<void>;
}

interface ChatValue {
  messages: ChatMessage[];
  addMessage: (message: Omit<ChatMessage, "id" | "timestamp">) => string;
  updateMessage: (id: string, data: Partial<ChatMessage>) => void;
  addUserPrompt: (text: string) => void;
  messagesLoading: boolean;

  // Prompt limit
  promptCount: number;
  promptLimit: number;
  promptsRemaining: number;
  isPromptLimitReached: boolean;

  generationStatus: GenerationStatus;
  loadingStatus: LoadingStatusType | null;
  isGenerating: boolean;
  lastCreditError: CreditError | null;
  generationFailure: GenerationFailure | null;
  generateDesign: (prompt: string, editFrameId?: string) => Promise<void>;
  stopDesignGeneration: () => Promise<void>;
}

const MetaContext = createContext<MetaValue | undefined>(undefined);
const ViewportContext = createContext<ViewportValue | undefined>(undefined);
const SelectionContext = createContext<SelectionValue | undefined>(undefined);
const ImagesContext = createContext<ImagesValue | undefined>(undefined);
const ChatContext = createContext<ChatValue | undefined>(undefined);

export const CanvasProvider = ({
  children,
  initialImages,
  projectId,
  projectName,
  onCreditUpdate,
}: {
  children: ReactNode;
  initialImages?: ScreenImage[];
  projectId: string | null;
  projectName?: string | null;
  onCreditUpdate?: (creditInfo: Partial<DbUser>) => void;
}) => {
  const [images, setImages] = useState<ScreenImage[]>(initialImages ?? []);
  const [selectedImageIds, setSelectedImageIds] = useState<string[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [promptCount, setPromptCount] = useState(0);
  const [generationStatus, setGenerationStatus] = useState<GenerationStatus>({ isGenerating: false, currentStep: "idle" });
  const [loadingStatus, setLoadingStatus] = useState<LoadingStatusType | null>("idle");
  const [lastCreditError, setLastCreditError] = useState<CreditError | null>(null);
  const [generationFailure, setGenerationFailure] = useState<GenerationFailure | null>(null);
  const [zoom, setZoomState] = useState(1);
  const [pan, setPanState] = useState({ x: 0, y: 0 });

  const imagesRef = useRef(images);
  const activeGenerationIdRef = useRef<string | null>(null);
  const generationAbortRef = useRef<AbortController | null>(null);
  const wasRecoveringRef = useRef(false);
  useEffect(() => { imagesRef.current = images; }, [images]);

  // Message history is loaded via TanStack Query (cached, retried, deduped)
  // like the rest of the app. Local `messages` state still owns optimistic
  // updates during generation — we hydrate it from the query result below.
  const queryClient = useQueryClient();
  const generateMutation = useGenerateDesign();
  const { data: activeGeneration } = useActiveGeneration(projectId ?? "");
  const { data: loadedMessages, isLoading: messagesQueryLoading } =
    useGetProjectMessages(projectId ?? "");
  const messagesLoading = !!projectId && messagesQueryLoading;

  useEffect(() => {
    if (!projectId || !loadedMessages) return;
    const loaded: ChatMessage[] = loadedMessages
      .filter((message) => !(message.role === "assistant" && message.isError))
      .map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        timestamp: new Date(m.createdAt),
        isError: m.isError,
        isStreaming: false,
      }));
    setMessages(loaded);
    const userCount = loadedMessages.filter(
      (m) => m.role === "user" && !m.isError
    ).length;
    setPromptCount(userCount);
  }, [projectId, loadedMessages]);

  useEffect(() => {
    if (!projectId) return;

    if (activeGeneration) {
      wasRecoveringRef.current = true;
      activeGenerationIdRef.current = activeGeneration.id;
      return;
    }

    if (!wasRecoveringRef.current) return;
    wasRecoveringRef.current = false;
    activeGenerationIdRef.current = null;
    void Promise.all([
      queryClient.refetchQueries({ queryKey: ["project", projectId], exact: true }),
      queryClient.refetchQueries({ queryKey: ["project", projectId, "messages"], exact: true }),
    ]).then(() => {
      const refreshedProject = queryClient.getQueryData(["project", projectId]) as { frames?: Array<{
        id: string;
        title?: string | null;
        htmlContent?: string | null;
        viewport?: string | null;
        width?: number | null;
        height?: number | null;
        x: number;
        y: number;
        displayW?: number | null;
        displayH?: number | null;
        createdAt?: string;
      }> } | undefined;
      if (!refreshedProject?.frames) return;
      setImages(refreshedProject.frames.map((frame) => ({
        id: frame.id,
        name: frame.title ?? "Untitled",
        prompt: frame.title ?? "",
        htmlContent: frame.htmlContent ?? "",
        viewport: frame.viewport === "mobile" ? "mobile" : "web",
        status: "done",
        width: frame.width ?? (frame.viewport === "mobile" ? 390 : 1440),
        height: frame.height ?? (frame.viewport === "mobile" ? 844 : 900),
        x: frame.x,
        y: frame.y,
        displayW: frame.displayW ?? undefined,
        displayH: frame.displayH ?? undefined,
        createdAt: frame.createdAt ? new Date(frame.createdAt) : new Date(0),
      })));
    });
  }, [activeGeneration, projectId, queryClient]);

  // ── Reset on project switch ───────────────────────────────────────────────
  const prevProjectIdRef = useRef(projectId);
  useEffect(() => {
    if (projectId === prevProjectIdRef.current) return;
    prevProjectIdRef.current = projectId;
    setImages(initialImages ?? []);
    setSelectedImageIds([]);
    setMessages([]);
    setPromptCount(0);
    setGenerationStatus({ isGenerating: false, currentStep: "idle" });
    setLoadingStatus("idle");
    setLastCreditError(null);
    setGenerationFailure(null);
    setZoomState(1);
    setPanState({ x: 0, y: 0 });
  }, [projectId, initialImages]);

  // ── Viewport ──────────────────────────────────────────────────────────────
  const setZoom = useCallback((value: number | ((prev: number) => number)) => {
    setZoomState((prev) => {
      const next = typeof value === "function" ? value(prev) : value;
      return Math.max(0.1, Math.min(3, next));
    });
  }, []);
  const zoomIn = useCallback(() => setZoom((p) => Math.min(p + 0.15, 3)), [setZoom]);
  const zoomOut = useCallback(() => setZoom((p) => Math.max(p - 0.15, 0.1)), [setZoom]);
  const resetView = useCallback(() => { setZoomState(1); setPanState({ x: 0, y: 0 }); }, []);
  const setPan = useCallback(
    (value: { x: number; y: number } | ((prev: { x: number; y: number }) => { x: number; y: number })) => {
      setPanState((prev) => (typeof value === "function" ? value(prev) : value));
    }, []
  );

  // ── Messages ──────────────────────────────────────────────────────────────
  const addMessage = useCallback((message: Omit<ChatMessage, "id" | "timestamp">) => {
    const newMessage: ChatMessage = {
      ...message,
      id: Math.random().toString(36).slice(2),
      timestamp: new Date(),
    };
    setMessages((prev) => {
      const next = [...prev, newMessage];
      return next.length > 50 ? next.slice(next.length - 50) : next;
    });
    return newMessage.id;
  }, []);

  const updateMessage = useCallback((id: string, data: Partial<ChatMessage>) => {
    setMessages((prev) => prev.map((msg) => (msg.id === id ? { ...msg, ...data } : msg)));
  }, []);

  const removeMessage = useCallback((id: string) => {
    setMessages((prev) => prev.filter((message) => message.id !== id));
  }, []);

  const addUserPrompt = useCallback(
    (text: string) => addMessage({ role: "user", content: text, isError: false }),
    [addMessage]
  );

  const updateLastAssistantMessage = useCallback((content: string, isStreaming: boolean) => {
    setMessages((prev) => {
      const updated = [...prev];
      for (let i = updated.length - 1; i >= 0; i--) {
        if (updated[i].role === "assistant" && updated[i].isStreaming) {
          updated[i] = { ...updated[i], isStreaming, content };
          break;
        }
      }
      return updated;
    });
  }, []);

  // ── Generation ────────────────────────────────────────────────────────────
  const generateDesign = useCallback(async (
    prompt: string,
    editFrameId?: string
  ) => {
    if (!projectId || promptCount >= PROMPT_LIMIT) return;

    setLastCreditError(null);
    setGenerationFailure(null);
    const tempFrameId = `temp-${Date.now()}`;
    const currentCount = imagesRef.current.length;
    const { x: tempX, y: tempY } = getCanvasPosition(0, currentCount);
    const previousFrame = editFrameId
      ? imagesRef.current.find((frame) => frame.id === editFrameId)
      : undefined;

    addMessage({ role: "user", content: prompt, isError: false });
    const assistantMessageId = addMessage({ role: "assistant", content: "Analyzing your request…", isStreaming: true, isError: false });
    setGenerationStatus({ isGenerating: true, currentStep: "thinking", progress: 0.05 });
    setLoadingStatus("thinking");

    if (!editFrameId) {
      setImages((previous) => [
        ...previous,
        {
          id: tempFrameId,
          canvasId: tempFrameId,
          name: `Design ${currentCount + 1}`,
          prompt,
          htmlContent: "",
          viewport: "web",
          status: "generating",
          width: 1440,
          height: 900,
          x: tempX,
          y: tempY,
          createdAt: new Date(),
        },
      ]);
    } else {
      setImages((previous) => previous.map((frame) =>
        frame.id === editFrameId ? { ...frame, status: "generating" as const } : frame
      ));
    }

    let streamedHtml = "";
    let streamUpdateTimer: number | null = null;
    let hasStartedStreaming = false;
    const publishStreamedHtml = () => {
      streamUpdateTimer = null;
      const targetId = editFrameId ?? tempFrameId;
      const streamedViewport = getStreamedViewport(streamedHtml);
      setImages((previous) => previous.map((frame) =>
        frame.id === targetId
          ? {
              ...frame,
              streamedHtml,
              ...streamedViewport,
            }
          : frame
      ));
      setGenerationStatus((current) => ({
        ...current,
        progress: Math.min(0.9, (current.progress ?? 0.12) + 0.03),
      }));
    };

    try {
      const abortController = new AbortController();
      generationAbortRef.current = abortController;
      const { status, data } = await generateMutation.mutateAsync({
        prompt,
        projectId,
        model: DEFAULT_DESIGN_MODEL,
        editFrameId,
        signal: abortController.signal,
        onStarted: (generationId) => {
          activeGenerationIdRef.current = generationId;
        },
        ...(editFrameId ? {} : { x: tempX, y: tempY }),
        onDelta: (delta) => {
          streamedHtml += delta;
          if (!streamUpdateTimer) {
            streamUpdateTimer = window.setTimeout(publishStreamedHtml, 250);
          }
          if (!hasStartedStreaming) {
            hasStartedStreaming = true;
            updateLastAssistantMessage("Building the interface…", true);
            setGenerationStatus({ isGenerating: true, currentStep: "generating", progress: 0.12 });
            setLoadingStatus("generating");
          }
        },
      });

      if (streamUpdateTimer) {
        window.clearTimeout(streamUpdateTimer);
        streamUpdateTimer = null;
      }

      if (status === 429 && data.error === "PROMPT_LIMIT") {
        updateLastAssistantMessage(data.message ?? "Prompt limit reached.", false);
        if (typeof data.limit === "number") setPromptCount(data.limit);
        throw new Error("PROMPT_LIMIT");
      }

      if (status === 402 || status === 403) {
        const message = data.error ?? "Not enough credits.";
        setLastCreditError({
          type: data.reason ?? "INSUFFICIENT_CREDITS",
          message,
          balance: data.balance ?? 0,
        });
        if (data.credits && onCreditUpdate) onCreditUpdate(data.credits);
        updateLastAssistantMessage(message, false);
        throw new Error("CREDIT_ERROR");
      }

      if (data.rateLimited) {
        const retryHint = typeof data.retryAfter === "number" && data.retryAfter > 0
          ? ` Try again in about ${data.retryAfter}s.`
          : "";
        updateLastAssistantMessage(`${data.error ?? "The code model is busy right now."}${retryHint}`, false);
        throw new Error("RATE_LIMITED");
      }

      if (!data.success || !data.htmlContent) {
        throw new Error(data.error || "Code generation failed.");
      }

      const targetId = editFrameId ?? tempFrameId;
      setImages((previous) => previous.map((frame) =>
        frame.id === targetId
          ? {
              ...frame,
              id: data.finalId ?? frame.id,
              htmlContent: data.htmlContent!,
              streamedHtml: undefined,
              viewport: data.viewport ?? frame.viewport,
              width: data.width ?? frame.width,
              height: data.height ?? frame.height,
              status: "done" as const,
              x: data.x ?? frame.x,
              y: data.y ?? frame.y,
            }
          : frame
      ));

      if (data.credits && onCreditUpdate) onCreditUpdate(data.credits);
      if (typeof data.promptCount === "number") setPromptCount(data.promptCount);
      queryClient.setQueryData(["project", projectId, "active-generation"], null);
      void queryClient.refetchQueries({ queryKey: ["project", projectId, "messages"] });
      updateLastAssistantMessage(editFrameId ? "Design code updated." : "Design code generated.", false);
      setGenerationStatus({ isGenerating: false, currentStep: "completed", progress: 1 });
      setLoadingStatus("completed");
      window.setTimeout(() => {
        setGenerationStatus({ isGenerating: false, currentStep: "idle" });
        setLoadingStatus("idle");
      }, 2000);
    } catch (error) {
      if (streamUpdateTimer) {
        window.clearTimeout(streamUpdateTimer);
        streamUpdateTimer = null;
      }

      const isAborted = error instanceof Error && error.name === "AbortError";
      const message = isAborted
        ? "Generation stopped."
        : error instanceof Error ? error.message : "Code generation failed.";
      queryClient.setQueryData(["project", projectId, "active-generation"], null);
      activeGenerationIdRef.current = null;
      generationAbortRef.current = null;
      if (isAborted && streamedHtml) {
        const targetId = editFrameId ?? tempFrameId;
        setImages((previous) => previous.map((frame) =>
          frame.id === targetId
            ? {
                ...frame,
                htmlContent: streamedHtml,
                streamedHtml: undefined,
                status: "done" as const,
              }
            : frame
        ));
      } else if (!editFrameId) {
        setImages((previous) => previous.filter((frame) => frame.id !== tempFrameId));
      } else if (previousFrame) {
        setImages((previous) => previous.map((frame) =>
          frame.id === editFrameId ? previousFrame : frame
        ));
      }
      if (!isAborted && !["PROMPT_LIMIT", "CREDIT_ERROR"].includes(message)) {
        removeMessage(assistantMessageId);
        setGenerationFailure("SERVICE_UNAVAILABLE");
      } else if (isAborted) {
        updateLastAssistantMessage(message, false);
        void queryClient.refetchQueries({ queryKey: ["project", projectId, "messages"] });
      }
      setGenerationStatus({ isGenerating: false, currentStep: "idle" });
      setLoadingStatus("idle");
    } finally {
      generationAbortRef.current = null;
    }
  }, [projectId, promptCount, addMessage, updateLastAssistantMessage, removeMessage, onCreditUpdate, queryClient, generateMutation]);

  const stopDesignGeneration = useCallback(async () => {
    if (!projectId) return;

    const stopRequest = stopGeneration(projectId);
    generationAbortRef.current?.abort();
    activeGenerationIdRef.current = null;
    queryClient.setQueryData(["project", projectId, "active-generation"], null);
    setGenerationStatus({ isGenerating: false, currentStep: "idle" });
    setLoadingStatus("idle");

    try {
      await stopRequest;
    } catch {
      void queryClient.invalidateQueries({ queryKey: ["project", projectId, "active-generation"] });
    }
  }, [projectId, queryClient]);

  // ── Frame CRUD ────────────────────────────────────────────────────────────
  const addImage = useCallback((image: ScreenImage) => setImages((prev) => [...prev, image]), []);

  const updateImage = useCallback((id: string, data: Partial<ScreenImage>) => {
    setImages((prev) =>
      prev.map((img) => {
        if (img.id !== id) return img;
        const next = { ...img, ...data };
        if (data.id && data.id !== id) {
          setSelectedImageIds((sel) => sel.map((sid) => (sid === id ? data.id! : sid)));
        }
        return next;
      })
    );
  }, []);

  const deleteImage = useCallback((id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
    setSelectedImageIds((prev) => prev.filter((sid) => sid !== id));
  }, []);

  const deleteSelected = useCallback(() => {
    setSelectedImageIds((prev) => {
      setImages((imgs) => imgs.filter((img) => !prev.includes(img.id)));
      return [];
    });
  }, []);

  const toggleImageSelection = useCallback((id: string, multi = false) => {
    setSelectedImageIds((prev) => {
      if (multi) return prev.includes(id) ? prev.filter((sid) => sid !== id) : [...prev, id];
      return prev.length === 1 && prev[0] === id ? [] : [id];
    });
  }, []);

  const clearSelection = useCallback(() => setSelectedImageIds([]), []);

  const isPromptLimitReached = promptCount >= PROMPT_LIMIT;
  const promptsRemaining = Math.max(0, PROMPT_LIMIT - promptCount);
  const effectiveGenerationStatus = useMemo<GenerationStatus>(
    () => activeGeneration
      ? { isGenerating: true, currentStep: "generating", progress: 0.12 }
      : generationStatus,
    [activeGeneration, generationStatus]
  );

  // Each slice gets its own memoized value + Context so that a change in one
  // (e.g. `pan` on mousemove) only re-renders that slice's consumers, not the
  // whole tree. All state still lives in this single component; we split the
  // *subscription surface*, not the ownership.
  const metaValue = useMemo<MetaValue>(
    () => ({ projectName: projectName ?? null, onCreditUpdate }),
    [projectName, onCreditUpdate]
  );

  const viewportValue = useMemo<ViewportValue>(
    () => ({ zoom, zoomIn, zoomOut, setZoom, resetView, pan, setPan }),
    [zoom, zoomIn, zoomOut, setZoom, resetView, pan, setPan]
  );

  const selectionValue = useMemo<SelectionValue>(
    () => ({ selectedImageIds, setSelectedImageIds, toggleImageSelection, clearSelection, deleteSelected }),
    [selectedImageIds, setSelectedImageIds, toggleImageSelection, clearSelection, deleteSelected]
  );

  const imagesValue = useMemo<ImagesValue>(
    () => ({ images, addImage, updateImage, deleteImage, generateDesign }),
    [images, addImage, updateImage, deleteImage, generateDesign]
  );

  const chatValue = useMemo<ChatValue>(
    () => ({
      messages, addMessage, updateMessage, addUserPrompt, messagesLoading,
      promptCount, promptLimit: PROMPT_LIMIT, promptsRemaining, isPromptLimitReached,
      generationStatus: effectiveGenerationStatus,
      loadingStatus: activeGeneration ? "generating" : loadingStatus,
      isGenerating: effectiveGenerationStatus.isGenerating,
      lastCreditError, generationFailure, generateDesign, stopDesignGeneration,
    }),
    [
      messages, addMessage, updateMessage, addUserPrompt, messagesLoading,
      promptCount, promptsRemaining, isPromptLimitReached,
      effectiveGenerationStatus, activeGeneration, loadingStatus,
      lastCreditError, generationFailure, generateDesign, stopDesignGeneration,
    ]
  );

  return (
    <MetaContext.Provider value={metaValue}>
      <ViewportContext.Provider value={viewportValue}>
        <SelectionContext.Provider value={selectionValue}>
          <ImagesContext.Provider value={imagesValue}>
            <ChatContext.Provider value={chatValue}>
              {children}
            </ChatContext.Provider>
          </ImagesContext.Provider>
        </SelectionContext.Provider>
      </ViewportContext.Provider>
    </MetaContext.Provider>
  );
};

function useContextOrThrow<T>(ctx: React.Context<T | undefined>, name: string): T {
  const value = useContext(ctx);
  if (value === undefined) throw new Error(`${name} must be used within a CanvasProvider`);
  return value;
}

export const useCanvasMeta = () => useContextOrThrow(MetaContext, "useCanvasMeta");
export const useCanvasViewport = () => useContextOrThrow(ViewportContext, "useCanvasViewport");
export const useCanvasSelection = () => useContextOrThrow(SelectionContext, "useCanvasSelection");
export const useCanvasImages = () => useContextOrThrow(ImagesContext, "useCanvasImages");
export const useCanvasChat = () => useContextOrThrow(ChatContext, "useCanvasChat");