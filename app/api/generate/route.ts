import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import OpenAI, { APIError, RateLimitError } from "openai";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { parseBody } from "@/lib/validation";
import {
  buildDesignPrompt,
  DEFAULT_DESIGN_MODEL,
  getGeneratedViewport,
  stripCodeFence,
} from "@/lib/prompt";
import {
  buildCreditInfo,
  refundCredits,
  reserveCredits,
  settleCreditReservation,
  syncClerkUser,
} from "@/features/credits/lib/credits";
import { MAX_USER_MESSAGES_PER_PROJECT } from "@/features/chat/lib/chat-history";

const UPSTREAM_BODY_PREVIEW_LIMIT = 16_384;
const SENSITIVE_HEADERS = new Set([
  "authorization",
  "cookie",
  "proxy-authorization",
  "set-cookie",
  "x-api-key",
]);

function getLoggedHeaders(headers: Headers): Record<string, string> {
  return Object.fromEntries(
    Array.from(headers.entries(), ([name, value]) => [
      name,
      SENSITIVE_HEADERS.has(name.toLowerCase()) ? "[REDACTED]" : value,
    ])
  );
}

function getRuntimeDiagnostics() {
  return {
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    vercel: process.env.VERCEL === "1",
    vercelEnv: process.env.VERCEL_ENV ?? null,
    vercelRegion: process.env.VERCEL_REGION ?? process.env.VERCEL_FUNCTION_REGION ?? null,
    deploymentId: process.env.VERCEL_DEPLOYMENT_ID ?? null,
  };
}

const diagnosticFetch: typeof fetch = async (input, init) => {
  const startedAt = Date.now();
  const request = new Request(input, init);

  try {
    const response = await fetch(request);
    const contentType = response.headers.get("content-type") ?? "";
    const expectedResponse = response.ok && (
      contentType.includes("text/event-stream") || contentType.includes("application/json")
    );
    let bodyPreview: string | null = null;
    let bodyTruncated = false;

    if (!expectedResponse) {
      const body = await response.clone().text().catch((error: unknown) =>
        `[response body unreadable: ${error instanceof Error ? error.message : String(error)}]`
      );
      bodyPreview = body.slice(0, UPSTREAM_BODY_PREVIEW_LIMIT);
      bodyTruncated = body.length > UPSTREAM_BODY_PREVIEW_LIMIT;
    }

    console.info("[generate:upstream] response", {
      request: {
        method: request.method,
        url: request.url,
        headers: getLoggedHeaders(request.headers),
      },
      response: {
        status: response.status,
        statusText: response.statusText,
        url: response.url,
        redirected: response.redirected,
        headers: getLoggedHeaders(response.headers),
        bodyPreview,
        bodyTruncated,
      },
      durationMs: Date.now() - startedAt,
      runtime: getRuntimeDiagnostics(),
    });

    return response;
  } catch (error) {
    console.error("[generate:upstream] fetch failed", {
      request: {
        method: request.method,
        url: request.url,
        headers: getLoggedHeaders(request.headers),
      },
      error: {
        name: error instanceof Error ? error.name : typeof error,
        message: error instanceof Error ? error.message : String(error),
        cause: error instanceof Error && error.cause != null ? String(error.cause) : null,
      },
      durationMs: Date.now() - startedAt,
      runtime: getRuntimeDiagnostics(),
    });
    throw error;
  }
};

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: "https://example.invalid/v1",
  timeout: 290_000,
  fetch: diagnosticFetch,
  defaultHeaders: {
    "User-Agent": "redacted-client/0.21.1 (win32; x64)",
     "x-stainless-arch": "x64",
      "x-stainless-lang": "js",
      "x-stainless-os": "Windows",
      "x-stainless-package-version": "5.11.0",
      "x-stainless-retry-count": "0",
      "x-stainless-runtime": "node",
      "x-stainless-runtime-version": "v22.21.0",
        "accept-language": "*",
      "sec-fetch-mode": "cors",
      "accept-encoding": "gzip, deflate",
  },

  maxRetries: 0,
});
const activeUpstreamRequests = new Map<string, AbortController>();

export const maxDuration = 300;
export const runtime = "nodejs";

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const MAX_DESIGN_OUTPUT_TOKENS = 32_000;

const GenerateSchema = z.object({
  prompt: z.string().trim().min(1, "prompt is required").max(4000),
  projectId: z.string().regex(OBJECT_ID, "invalid projectId"),
  model: z.literal(DEFAULT_DESIGN_MODEL),
  editFrameId: z.string().min(1).optional(),
  x: z.number().optional(),
  y: z.number().optional(),
});

const CancelSchema = z.object({
  projectId: z.string().regex(OBJECT_ID, "invalid projectId"),
});

export async function GET(req: NextRequest) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const projectId = new URL(req.url).searchParams.get("projectId");
  if (!projectId || !OBJECT_ID.test(projectId)) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const generation = await prisma.message.findFirst({
    where: {
      projectId,
      role: "assistant",
      status: "RUNNING",
      project: { is: { user: { is: { clerkId } } } },
    },
    orderBy: { createdAt: "desc" },
    select: { id: true, editFrameId: true, createdAt: true },
  });

  return NextResponse.json({
    generation: generation ? { ...generation, state: "RUNNING" as const } : null,
  });
}

export async function PATCH(req: NextRequest) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = await parseBody(req, CancelSchema);
  if (!parsed.ok) return parsed.response;

  const generation = await prisma.message.findFirst({
    where: {
      projectId: parsed.data.projectId,
      role: "assistant",
      status: "RUNNING",
      project: { is: { user: { is: { clerkId } } } },
    },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  if (!generation) return NextResponse.json({ stopped: false });

  const result = await prisma.message.updateMany({
    where: { id: generation.id, status: "RUNNING" },
    data: { status: "CANCELED", content: "Generation stopped." },
  });

  if (result.count > 0) activeUpstreamRequests.get(generation.id)?.abort();
  return NextResponse.json({ stopped: result.count > 0 });
}

export async function POST(req: NextRequest) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = await parseBody(req, GenerateSchema);
  if (!parsed.ok) return parsed.response;

  const { prompt, projectId, model, editFrameId, x: clientX, y: clientY } = parsed.data;
  const operation = editFrameId ? "EDIT" : "GENERATE";
  const reqId = randomUUID().slice(0, 8);

  const [foundUser, project, existingFrame, runningGeneration] = await Promise.all([
    prisma.user.findUnique({
      where: { clerkId },
      select: { id: true, plan: true, credits: true, creditsResetAt: true },
    }),
    prisma.project.findFirst({
      where: { id: projectId },
      select: { id: true, userId: true, operationCount: true },
    }),
    editFrameId
      ? prisma.frame.findFirst({ where: { id: editFrameId, projectId }, select: { htmlContent: true } })
      : Promise.resolve(null),
    prisma.message.findFirst({
      where: { projectId, role: "assistant", status: "RUNNING" },
      select: { id: true },
    }),
  ]);

  let dbUser = foundUser;
  if (!dbUser) {
    const clerkUser = await currentUser();
    const email = clerkUser?.emailAddresses[0]?.emailAddress;
    if (!email) return NextResponse.json({ error: "Account not set up. Please refresh." }, { status: 403 });
    dbUser = await syncClerkUser({
      clerkId,
      email,
      name: [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(" ") || null,
    });
  }
  if (!project || project.userId !== dbUser.id) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  if (editFrameId && !existingFrame) {
    return NextResponse.json({ error: "Frame to edit not found" }, { status: 404 });
  }
  if (runningGeneration) {
    return NextResponse.json({ error: "A generation is already running for this project." }, { status: 409 });
  }

  const reservation = await prisma.project.updateMany({
    where: { id: projectId, userId: dbUser.id, operationCount: { lt: MAX_USER_MESSAGES_PER_PROJECT } },
    data: { operationCount: { increment: 1 } },
  });
  if (reservation.count === 0) {
    return NextResponse.json(
      {
        error: "PROMPT_LIMIT",
        message: `This project has reached its ${MAX_USER_MESSAGES_PER_PROJECT}-prompt limit. Create a new project to keep designing.`,
        count: MAX_USER_MESSAGES_PER_PROJECT,
        limit: MAX_USER_MESSAGES_PER_PROJECT,
      },
      { status: 429 }
    );
  }

  const releaseReservation = async () => {
    try {
      await prisma.project.updateMany({
        where: { id: projectId, userId: dbUser.id, operationCount: { gt: 0 } },
        data: { operationCount: { decrement: 1 } },
      });
    } catch (error) {
      console.error("[generate] failed to release prompt-limit reservation", error);
    }
  };

  const creditReservation = await reserveCredits({
    userId: dbUser.id,
    operation,
    availableCredits: dbUser.credits,
    description: `${operation}: ${prompt.slice(0, 80)}`,
    frameId: editFrameId,
  });

  if (!creditReservation.ok || !creditReservation.reservation) {
    await releaseReservation();
    return NextResponse.json(
      {
        error: "You are out of credits. Get more credits to continue.",
        reason: "INSUFFICIENT_CREDITS",
        balance: creditReservation.balance,
      },
      { status: 402 }
    );
  }

  const reservedCredits = creditReservation.reservation.amount;
  const creditOutputTokenLimit = creditReservation.reservation.maxOutputTokens;
  const maxOutputTokens = Math.min(creditOutputTokenLimit, MAX_DESIGN_OUTPUT_TOKENS);
  const creditLimited = creditOutputTokenLimit <= MAX_DESIGN_OUTPUT_TOKENS;

  let assistantMessageId: string;
  try {
    await prisma.message.create({
      data: { projectId, role: "user", content: prompt, isError: false },
    });
    const assistantMessage = await prisma.message.create({
      data: {
        projectId,
        role: "assistant",
        content: "Analyzing your request...",
        status: "RUNNING",
        editFrameId,
        isError: false,
      },
      select: { id: true },
    });
    assistantMessageId = assistantMessage.id;
  } catch (error) {
    await refundCredits({
      userId: dbUser.id,
      operation,
      amount: reservedCredits,
      description: "Refund: generation could not be started",
      frameId: editFrameId,
    });
    await releaseReservation();
    console.error(`[generate:${reqId}] failed to persist generation`, error);
    return NextResponse.json({ error: `Generation could not be started. (ref ${reqId})` }, { status: 500 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let responseOpen = true;
      const send = (event: unknown) => {
        if (!responseOpen) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          responseOpen = false;
        }
      };
      const close = () => {
        if (!responseOpen) return;
        try {
          controller.close();
        } catch {
          responseOpen = false;
          return;
        }
        responseOpen = false;
      };
      let creditSettled = false;
      let chargedCredits = 0;
      const refundCharge = async (description: string) => {
        const amount = creditSettled ? chargedCredits : reservedCredits;
        if (amount <= 0) return;
        await refundCredits({
          userId: dbUser.id,
          operation,
          amount,
          description,
          frameId: editFrameId,
        });
        creditSettled = true;
        chargedCredits = 0;
      };
      const settleCharge = async (outputTokens: number) => {
        if (!creditSettled) {
          const settled = await settleCreditReservation({
            userId: dbUser.id,
            operation,
            reservedAmount: reservedCredits,
            outputTokens,
            frameId: editFrameId,
          });
          chargedCredits = settled.chargedAmount;
          creditSettled = true;
        }
        const user = await prisma.user.findUnique({
          where: { id: dbUser.id },
          select: { credits: true },
        });
        return user?.credits ?? 0;
      };
      const finishCanceled = async () => {
        await refundCharge("Refund: generation stopped");
        await prisma.message.updateMany({
          where: { id: assistantMessageId, status: { in: ["RUNNING", "CANCELED"] } },
          data: { status: "CANCELED", content: "Generation stopped." },
        });
        send({ type: "error", success: false, canceled: true, refunded: true, error: "Generation stopped." });
        close();
      };
      const finishFailed = async (
        message: string,
        rateLimited = false,
        retryAfter: number | null = null,
        refund = true
      ) => {
        if (refund) await refundCharge(`Refund: ${message.slice(0, 80) || "generation failed"}`);
        await releaseReservation();
        await prisma.message.update({
          where: { id: assistantMessageId },
          data: { status: "FAILED", content: message },
        });
        send({ type: "error", success: false, refunded: refund, rateLimited, retryAfter, reqId, error: message });
        close();
      };

      send({ type: "started", generationId: assistantMessageId });
      let generatedHtml = "";
      let outputTokens = 0;
      let finishReason: string | null = null;
      let settledBalance = creditReservation.balance;
      const upstreamController = new AbortController();
      const abortUpstream = () => upstreamController.abort();
      req.signal.addEventListener("abort", abortUpstream, { once: true });
      activeUpstreamRequests.set(assistantMessageId, upstreamController);

      try {
        const completion = await openai.chat.completions.create(
          {
            model,
            stream: true,
            stream_options: { include_usage: true },
            max_completion_tokens: maxOutputTokens,
            messages: [{ role: "user", content: buildDesignPrompt(prompt, existingFrame?.htmlContent ?? undefined) }],
          },
          { signal: upstreamController.signal }
        );

        for await (const chunk of completion) {
          outputTokens = chunk.usage?.completion_tokens ?? outputTokens;
          finishReason = chunk.choices[0]?.finish_reason ?? finishReason;
          const delta = chunk.choices[0]?.delta?.content ?? "";
          if (!delta) continue;
          generatedHtml += delta;
          send({ type: "delta", html: delta });
        }

        settledBalance = await settleCharge(outputTokens);
        if (finishReason === "length" && creditLimited) {
          const message = "You are out of credits. Get more credits to continue.";
          await releaseReservation();
          await prisma.message.update({
            where: { id: assistantMessageId },
            data: { status: "FAILED", content: message },
          });
          send({
            type: "error",
            success: false,
            reason: "INSUFFICIENT_CREDITS",
            balance: settledBalance,
            credits: buildCreditInfo({
              id: dbUser.id,
              plan: dbUser.plan,
              credits: settledBalance,
              creditsResetAt: dbUser.creditsResetAt,
            }),
            error: message,
          });
          close();
          return;
        }

        generatedHtml = stripCodeFence(generatedHtml);
        if (!generatedHtml) throw new Error("The model returned empty HTML");
      } catch (error: unknown) {
        const current = await prisma.message.findUnique({
          where: { id: assistantMessageId },
          select: { status: true },
        });
        if (upstreamController.signal.aborted || current?.status === "CANCELED") {
          await finishCanceled();
        } else if (error instanceof RateLimitError) {
          const retryAfter = Number(error.headers?.get?.("retry-after")) || null;
          await finishFailed(
            "The code model is busy right now. Your credit was refunded; please try again shortly.",
            true,
            retryAfter
          );
        } else {
          const apiError = error instanceof APIError ? error : null;
          const cause = error instanceof Error ? error.cause : null;
          console.error(`[generate:${reqId}] model call failed`, {
            operation,
            editFrameId: editFrameId ?? null,
            model,
            maxOutputTokens,
            error: {
              name: error instanceof Error ? error.name : typeof error,
              message: error instanceof Error ? error.message : String(error),
              stack: error instanceof Error ? error.stack ?? null : null,
              status: apiError?.status ?? null,
              code: apiError?.code ?? null,
              type: apiError?.type ?? null,
              param: apiError?.param ?? null,
              requestId: apiError?.requestID ?? null,
              headers: apiError?.headers ? getLoggedHeaders(apiError.headers) : null,
              body: apiError?.error ?? null,
              cause: cause instanceof Error
                ? { name: cause.name, message: cause.message, stack: cause.stack ?? null }
                : cause == null ? null : String(cause),
            },
            runtime: getRuntimeDiagnostics(),
          });
          await finishFailed(`Code generation failed. Credits refunded. (ref ${reqId})`);
        }
        return;
      } finally {
        req.signal.removeEventListener("abort", abortUpstream);
        activeUpstreamRequests.delete(assistantMessageId);
      }

      const current = await prisma.message.findUnique({
        where: { id: assistantMessageId },
        select: { status: true },
      });
      if (current?.status === "CANCELED") {
        await finishCanceled();
        return;
      }

      try {
        const claimed = await prisma.message.updateMany({
          where: { id: assistantMessageId, status: "RUNNING" },
          data: { status: "COMPLETED" },
        });
        if (claimed.count === 0) {
          await finishCanceled();
          return;
        }

        const dimensions = getGeneratedViewport(generatedHtml);
        const existingFramesCount = !editFrameId && clientX == null
          ? await prisma.frame.count({ where: { projectId } })
          : 0;

        const frame = editFrameId
          ? await prisma.frame.update({
              where: { id: editFrameId },
              data: {
                htmlContent: generatedHtml,
                viewport: dimensions.viewport,
                width: dimensions.width,
                height: dimensions.height,
              },
            })
          : await prisma.frame.create({
              data: {
                projectId,
                title: prompt.slice(0, 100),
                htmlContent: generatedHtml,
                viewport: dimensions.viewport,
                width: dimensions.width,
                height: dimensions.height,
                x: clientX ?? 50 + (existingFramesCount % 3) * 600,
                y: clientY ?? 50 + Math.floor(existingFramesCount / 3) * 420,
              },
            });

        const assistantContent = editFrameId ? "Design code updated." : "Design code generated.";
        await prisma.message.update({
          where: { id: assistantMessageId },
          data: { status: "COMPLETED", content: assistantContent, frameId: frame.id },
        });

        send({
          type: "done",
          success: true,
          generationId: assistantMessageId,
          finalId: frame.id,
          htmlContent: generatedHtml,
          viewport: frame.viewport,
          width: frame.width,
          height: frame.height,
          x: frame.x,
          y: frame.y,
          credits: buildCreditInfo({
            id: dbUser.id,
            plan: dbUser.plan,
            credits: settledBalance,
            creditsResetAt: dbUser.creditsResetAt,
          }),
          promptCount: project.operationCount + 1,
          promptLimit: MAX_USER_MESSAGES_PER_PROJECT,
        });
        close();
      } catch (error) {
        console.error(`[generate:${reqId}] persistence failed after generation`, {
          userId: dbUser.id,
          projectId,
          operation,
          editFrameId,
        }, error);
        await finishFailed(`Your design was generated but could not be saved. (ref ${reqId})`);
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Content-Type-Options": "nosniff",
    },
  });
}