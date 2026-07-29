"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { DEFAULT_DESIGN_MODEL, type DesignModel } from "@/lib/prompt";

export interface GenerateRequest {
  prompt: string;
  projectId: string;
  model: DesignModel;
  editFrameId?: string;
  x?: number;
  y?: number;
  signal?: AbortSignal;
  onStarted?: (generationId: string) => void;
  onDelta?: (html: string) => void;
}

export interface GenerateResponse {
  success?: boolean;
  generationId?: string;
  finalId?: string;
  htmlContent?: string;
  viewport?: "web" | "mobile";
  width?: number;
  height?: number;
  x?: number;
  y?: number;
  credits?: unknown;
  promptCount?: number;
  promptLimit?: number;
  error?: string;
  message?: string;
  reason?: "NO_PLAN" | "INSUFFICIENT_CREDITS";
  balance?: number;
  limit?: number;
  refunded?: boolean;
  canceled?: boolean;
  rateLimited?: boolean;
  retryAfter?: number | null;
  reqId?: string;
}

export interface GenerateResult {
  status: number;
  data: GenerateResponse;
}

export interface ActiveGeneration {
  id: string;
  state: "RUNNING";
  editFrameId?: string | null;
  createdAt: string;
}

async function postGenerate(body: GenerateRequest): Promise<GenerateResult> {
  const { onStarted, onDelta, signal, ...payload } = body;
  const response = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, model: DEFAULT_DESIGN_MODEL }),
    signal,
  });

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("x-ndjson")) {
    const data = (await response.json().catch(() => ({}))) as GenerateResponse;
    return { status: response.status, data };
  }

  if (!response.body) {
    return { status: 502, data: { success: false, error: "Generation stream was unavailable." } };
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let final: GenerateResponse | null = null;

  const handleLine = (line: string) => {
    if (!line.trim()) return;
    try {
      const event = JSON.parse(line) as GenerateResponse & { type?: string; html?: string };
      if (event.type === "started" && event.generationId) {
        onStarted?.(event.generationId);
      } else if (event.type === "delta" && typeof event.html === "string") {
        onDelta?.(event.html);
      } else if (event.type === "done" || event.type === "error") {
        final = event;
      }
    } catch {
      return;
    }
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newlineIndex = buffer.indexOf("\n");
    while (newlineIndex !== -1) {
      handleLine(buffer.slice(0, newlineIndex));
      buffer = buffer.slice(newlineIndex + 1);
      newlineIndex = buffer.indexOf("\n");
    }
  }
  buffer += decoder.decode();
  if (buffer.trim()) handleLine(buffer);

  const terminalEvent = final as GenerateResponse | null;
  if (!terminalEvent) {
    return { status: 502, data: { success: false, error: "Generation stream ended unexpectedly." } };
  }

  return {
    status: terminalEvent.success ? 200 : terminalEvent.reason === "INSUFFICIENT_CREDITS" ? 402 : 502,
    data: terminalEvent,
  };
}

export async function stopGeneration(projectId: string): Promise<boolean> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const response = await fetch("/api/generate", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId }),
    });
    if (!response.ok) throw new Error("Could not stop generation.");
    const data = (await response.json()) as { stopped?: boolean };
    if (data.stopped === true) return true;
    await new Promise((resolve) => window.setTimeout(resolve, 250));
  }
  return false;
}

async function getActiveGeneration(projectId: string): Promise<ActiveGeneration | null> {
  const response = await fetch(`/api/generate?projectId=${encodeURIComponent(projectId)}`, {
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Could not load generation status.");
  const data = (await response.json()) as { generation?: ActiveGeneration | null };
  return data.generation ?? null;
}

export function useActiveGeneration(projectId: string) {
  return useQuery({
    queryKey: ["project", projectId, "active-generation"],
    queryFn: () => getActiveGeneration(projectId),
    enabled: !!projectId,
    staleTime: Number.POSITIVE_INFINITY,
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useGenerateDesign() {
  return useMutation({ mutationFn: postGenerate });
}
