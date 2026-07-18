/**
 * features/canvas/api/use-generate.ts
 *
 * TanStack mutation wrapping POST /api/generate.
 *
 * The server commits the credit, then streams the generation as NDJSON (one
 * JSON object per line) so the client can render low-res partial previews while
 * the full image is still rendering. Pre-flight failures (auth, prompt limit,
 * credits) still arrive as ordinary non-200 JSON *before* the stream begins, so
 * the caller branches on `status` exactly as it did with the old JSON response.
 *
 * We use `fetch` here rather than axios because the browser build of axios
 * can't expose a streaming response body — we need to read partial lines as
 * they arrive. Everything else in the data layer stays on axios.
 *
 * Stream protocol (only when status === 200):
 *   {"type":"partial","index":0,"imageUrl":"data:image/png;base64,..."}
 *   {"type":"done","success":true,"finalId":...,"imageUrl":...,"x":...,"y":...,"credits":...,"promptCount":...,"promptLimit":...}
 *   {"type":"error","success":false,"error":"...","refunded":true}
 */

"use client";

import { useMutation } from "@tanstack/react-query";

export interface GenerateRequest {
  prompt: string;
  projectId: string;
  referenceImages?: string[];
  editFrameId?: string;
  // Optimistic canvas position for a new frame, computed client-side. Sent so
  // the server can persist placement without a `frame.count` round-trip.
  x?: number;
  y?: number;
  // Called for each partial preview as it streams in. Not sent over the wire.
  onPartial?: (imageUrl: string, index: number) => void;
}

export interface GenerateResponse {
  success?: boolean;
  finalId?: string;
  imageUrl?: string;
  x?: number;
  y?: number;
  credits?: unknown;
  promptCount?: number;
  promptLimit?: number;
  // Error-path fields
  error?: string;
  message?: string;
  reason?: "NO_PLAN" | "INSUFFICIENT_CREDITS";
  balance?: number;
  limit?: number;
  refunded?: boolean;
  // Set when OpenAI rate-limited the (refunded) generation. retryAfter is
  // OpenAI's Retry-After in seconds, or null if it didn't send one.
  rateLimited?: boolean;
  retryAfter?: number | null;
  // Correlation id echoed on error paths — matches the server log line for the
  // failed request so support can trace a user's report to one log entry.
  reqId?: string;
}

export interface GenerateResult {
  status: number;
  data: GenerateResponse;
}

async function postGenerate(body: GenerateRequest): Promise<GenerateResult> {
  const { onPartial, ...payload } = body;

  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  // Pre-flight errors (429/402/403/401/400/5xx) come back as plain JSON before
  // any streaming starts. Branch on status as data, matching the old contract.
  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("x-ndjson")) {
    const data = (await res.json().catch(() => ({}))) as GenerateResponse;
    return { status: res.status, data };
  }

  // Streamed success path: parse NDJSON line-by-line. The terminal `done` or
  // `error` event becomes the resolved `data`; `partial` events fire onPartial.
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let final: GenerateResponse | null = null;

  const handleLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let event: any;
    try {
      event = JSON.parse(trimmed);
    } catch {
      return; // ignore a malformed/partial line; the buffer split guards this
    }
    if (event.type === "partial") {
      if (typeof event.imageUrl === "string") onPartial?.(event.imageUrl, event.index ?? 0);
    } else if (event.type === "done" || event.type === "error") {
      final = event as GenerateResponse;
    }
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newlineIndex: number;
    while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
      handleLine(buffer.slice(0, newlineIndex));
      buffer = buffer.slice(newlineIndex + 1);
    }
  }
  // Flush any trailing bytes without a newline terminator.
  if (buffer.trim()) handleLine(buffer);

  if (!final) {
    return { status: 502, data: { success: false, error: "Generation stream ended unexpectedly." } };
  }
  // A mid-stream `error` event carries success:false; surface it as a 502 so
  // the caller's existing failure branch handles it (the stream itself was 200).
  return { status: (final as GenerateResponse).success ? 200 : 502, data: final };
}

export function useGenerateDesign() {
  return useMutation({ mutationFn: postGenerate });
}
