export interface ScreenImage {
  id: string;
  canvasId?: string;
  name: string;
  prompt: string;
  htmlContent: string;
  streamedHtml?: string;
  viewport: "web" | "mobile";
  status: "pending" | "generating" | "done" | "error";
  progress?: number;
  error?: string;
  createdAt: Date;
  width: number;
  height: number;
  x: number;
  y: number;
  displayW?: number;
  displayH?: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
  isError?: boolean;
}

export interface GenerationStatus {
  isGenerating: boolean;
  currentStep: "idle" | "thinking" | "generating" | "completed" | "error";
  progress?: number;
}
