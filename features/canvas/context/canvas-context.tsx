"use client";

import { ScreenImage, ChatMessage, GenerationStatus } from "@/features/canvas/types/screens";
import { getCanvasPosition } from "@/features/canvas/lib/frames";
import { useGetProjectMessages } from "@/features/project/api/use-project-id";
import { useGenerateDesign } from "@/features/canvas/api/use-generate";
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

// Matches MAX_USER_MESSAGES_PER_PROJECT in chat-history.ts. Counts every
// generate AND edit (both write a user message), so it caps total operations
// per project — surfaced in the UI as "N/10 frames".
const PROMPT_LIMIT = 10;

interface MetaValue {
  projectName: string | null;
  onCreditUpdate?: (creditInfo: any) => void;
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
  generateDesign: (prompt: string, referenceImages?: string[], editFrameId?: string) => Promise<void>;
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
  generateDesign: (prompt: string, referenceImages?: string[], editFrameId?: string) => Promise<void>;
}

const MetaContext = createContext<MetaValue | undefined>(undefined);
const ViewportContext = createContext<ViewportValue | undefined>(undefined);
const SelectionContext = createContext<SelectionValue | undefined>(undefined);
const ImagesContext = createContext<ImagesValue | undefined>(undefined);
const ChatContext = createContext<ChatValue | undefined>(undefined);

function makeInitialState(initialImages: ScreenImage[] = []) {
  return {
    images: initialImages,
    selectedImageIds: [] as string[],
    messages: [] as ChatMessage[],
    generationStatus: { isGenerating: false, currentStep: "idle" } as GenerationStatus,
    loadingStatus: "idle" as LoadingStatusType,
    zoom: 1,
    pan: { x: 0, y: 0 },
  };
}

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
  onCreditUpdate?: (creditInfo: any) => void;
}) => {
  const [images, setImages] = useState<ScreenImage[]>(initialImages ?? []);
  const [selectedImageIds, setSelectedImageIds] = useState<string[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [promptCount, setPromptCount] = useState(0);
  const [generationStatus, setGenerationStatus] = useState<GenerationStatus>({ isGenerating: false, currentStep: "idle" });
  const [loadingStatus, setLoadingStatus] = useState<LoadingStatusType | null>("idle");
  const [lastCreditError, setLastCreditError] = useState<CreditError | null>(null);
  const [zoom, setZoomState] = useState(1);
  const [pan, setPanState] = useState({ x: 0, y: 0 });

  const imagesRef = useRef(images);
  useEffect(() => { imagesRef.current = images; }, [images]);

  // Message history is loaded via TanStack Query (cached, retried, deduped)
  // like the rest of the app. Local `messages` state still owns optimistic
  // updates during generation — we hydrate it from the query result below.
  const queryClient = useQueryClient();
  const generateMutation = useGenerateDesign();
  const { data: loadedMessages, isLoading: messagesQueryLoading } =
    useGetProjectMessages(projectId ?? "");
  const messagesLoading = !!projectId && messagesQueryLoading;

  useEffect(() => {
    if (!projectId || !loadedMessages) return;
    const loaded: ChatMessage[] = loadedMessages.map((m) => ({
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
    referenceImages: string[] = [],
    editFrameId?: string
  ) => {
    if (!projectId) return;

    // Client-side limit guard (server also checks — this just avoids the round trip)
    if (promptCount >= PROMPT_LIMIT) return;

    setLastCreditError(null);

    const tempImageId = `temp-${Date.now()}`;
    const currentCount = imagesRef.current.length;
    const { x: tempX, y: tempY } = getCanvasPosition(0, currentCount);

    const userContent = referenceImages.length > 0
      ? `${prompt}\n\n*Using ${referenceImages.length} selected frame${referenceImages.length > 1 ? "s" : ""} as reference*`
      : prompt;

    addMessage({ role: "user", content: userContent, isError: false });
    addMessage({ role: "assistant", content: "Generating design...", isStreaming: true, isError: false });

    setGenerationStatus({ isGenerating: true, currentStep: "generating", progress: 0.2 });
    setLoadingStatus("generating");

    if (!editFrameId) {
      setImages((prev) => [
        ...prev,
        {
          id: tempImageId,
          name: `Mockup ${currentCount + 1}`,
          status: "generating",
          imageUrl: null,
          // Match the generated image's 1024x1024 square, so the skeleton
          // occupies the same box the finished frame will (no resize jump).
          width: 1024,
          height: 1024,
          x: tempX,
          y: tempY,
          createdAt: new Date(),
        } as ScreenImage,
      ]);
    } else {
      setImages((prev) =>
        prev.map((img) => img.id === editFrameId
          ? { ...img, status: "generating" as const, imageUrl: null }
          : img
        )
      );
    }

    // Generation is a single blocking request now (no streamed partials), so
    // there's no real progress to report mid-flight. Ease a simulated bar
    // toward ~90% so the user sees motion during the multi-second wait; the
    // success/error paths below snap it to its final state and clear the timer.
    const progressTimer = setInterval(() => {
      setGenerationStatus((s) => {
        if (!s.isGenerating) return s;
        const next = Math.min(0.9, (s.progress ?? 0.2) + 0.05);
        return { ...s, currentStep: "generating", progress: next };
      });
    }, 600);

    try {
      const { status, data } = await generateMutation.mutateAsync({
        prompt,
        projectId,
        referenceImages,
        editFrameId,
        // Send the optimistic position so the server skips its frame.count query.
        ...(editFrameId ? {} : { x: tempX, y: tempY }),
      });
      clearInterval(progressTimer);

      // ── Prompt limit hit (server-side) ─────────────────────────────────
      if (status === 429 && data.error === "PROMPT_LIMIT") {
        updateLastAssistantMessage(data.message ?? "Prompt limit reached.", false);
        if (!editFrameId) setImages((prev) => prev.filter((img) => img.id !== tempImageId));
        setGenerationStatus({ isGenerating: false, currentStep: "idle" });
        setLoadingStatus("idle");
        // Sync count to confirmed limit
        if (typeof data.limit === "number") setPromptCount(data.limit);
        return;
      }

      // ── Credit errors ──────────────────────────────────────────────────
      if (status === 402 || status === 403) {
        const message = data.error ?? "Not enough credits.";
        const creditError: CreditError = {
          type: data.reason ?? "INSUFFICIENT_CREDITS",
          message,
          balance: data.balance ?? 0,
        };
        setLastCreditError(creditError);
        updateLastAssistantMessage(message, false);
        if (!editFrameId) setImages((prev) => prev.filter((img) => img.id !== tempImageId));
        else setImages((prev) => prev.map((img) => img.id === editFrameId ? { ...img, status: "error" as const } : img));
        setGenerationStatus({ isGenerating: false, currentStep: "idle" });
        setLoadingStatus("idle");
        return;
      }

      // ── Rate limited by the image service ──────────────────────────────
      // The credit was already refunded server-side. Surface a soft, retryable
      // message (with the server's Retry-After hint when present) instead of a
      // hard error, and roll back the optimistic frame.
      if (data.rateLimited) {
        const secs = typeof data.retryAfter === "number" && data.retryAfter > 0
          ? ` (about ${data.retryAfter}s)`
          : "";
        updateLastAssistantMessage(
          (data.error ?? "The image service is busy right now. Please try again in a moment.") + secs,
          false
        );
        if (!editFrameId) setImages((prev) => prev.filter((img) => img.id !== tempImageId));
        else setImages((prev) => prev.map((img) => img.id === editFrameId ? { ...img, status: "error" as const } : img));
        setGenerationStatus({ isGenerating: false, currentStep: "idle" });
        setLoadingStatus("idle");
        return;
      }
      
      
      if (!data.success) throw new Error(data.error || "Unknown error");

      // ── Success ────────────────────────────────────────────────────────
      const targetId = editFrameId ?? tempImageId;
      setImages((prev) =>
        prev.map((img) =>
          img.id === targetId
            ? {
                ...img,
                id: data.finalId ?? img.id,
                status: "done" as const,
                imageUrl: data.imageUrl ?? img.imageUrl,
                ...(editFrameId
                  ? {}
                  : { x: data.x ?? img.x, y: data.y ?? img.y, width: undefined, height: undefined }),
              }
            : img
        )
      );

      if (data.credits && onCreditUpdate) onCreditUpdate(data.credits);

      // Update prompt count from server response
      if (typeof data.promptCount === "number") {
        setPromptCount(data.promptCount);
      }

      // The server persisted a new message pair. Mark the cached history
      // stale (without an immediate refetch — our optimistic state is already
      // correct) so the next mount/refetch pulls the authoritative rows.
      if (projectId) {
        queryClient.invalidateQueries({
          queryKey: ["project", projectId, "messages"],
          refetchType: "none",
        });
      }

      updateLastAssistantMessage(
        editFrameId ? "Design updated!" : "Here is your generated design!",
        false
      );
      setGenerationStatus({ isGenerating: false, currentStep: "completed", progress: 1 });
      setLoadingStatus("completed");
      setTimeout(() => {
        setGenerationStatus({ isGenerating: false, currentStep: "idle" });
        setLoadingStatus("idle");
      }, 2000);

    } catch (error: any) {
      clearInterval(progressTimer);
      console.error("Generation error:", error);
      updateLastAssistantMessage(error.message || "Failed to generate design.", false);
      if (!editFrameId) setImages((prev) => prev.filter((img) => img.id !== tempImageId));
      else setImages((prev) => prev.map((img) => img.id === editFrameId ? { ...img, status: "error" as const } : img));
      setGenerationStatus({ isGenerating: false, currentStep: "idle" });
      setLoadingStatus("idle");
    }
  }, [projectId, promptCount, addMessage, updateLastAssistantMessage, onCreditUpdate, queryClient, generateMutation]);

  // ── Image CRUD ────────────────────────────────────────────────────────────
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
      generationStatus, loadingStatus, isGenerating: generationStatus.isGenerating,
      lastCreditError, generateDesign,
    }),
    [
      messages, addMessage, updateMessage, addUserPrompt, messagesLoading,
      promptCount, promptsRemaining, isPromptLimitReached,
      generationStatus, loadingStatus, lastCreditError, generateDesign,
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