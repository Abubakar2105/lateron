export interface ScreenImage {
    id: string;
    name: string;
    prompt: string;
    imageUrl: string | null;
    thumbnailUrl?: string | null;
    status: "pending" | "generating" | "done" | "error";
    progress?: number;
    error?: string;
    createdAt: Date;
    width?: number;   // Original AI width (e.g., 1024)
    height?: number;  // Original AI height (e.g., 1536)
    
    // Freeform Canvas Properties
    x: number;        // Position X on canvas
    y: number;        // Position Y on canvas
    displayW?: number; // Overridden width if manually resized
    displayH?: number; // Overridden height if manually resized
}

export interface ChatMessage {
    id: string;
    role: "user" | "assistant";
    content: string;
    timestamp: Date;
    imageIds?: string[];
    isStreaming?: boolean;
    imagePreviews?: string[];
    isError?: boolean;
}

export interface GenerationStatus {
    isGenerating: boolean;
    currentStep: "idle" | "thinking" | "generating" | "completed" | "error";
    progress?: number;
    estimatedTime?: number;
}