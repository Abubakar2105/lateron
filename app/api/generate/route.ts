import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import Anthropic, { RateLimitError } from "@anthropic-ai/sdk";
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

const modelFetch: typeof fetch = async (input, init) => {
  const response = await fetch(input, init);
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.toLowerCase().includes("text/html")) {
    const body = await response.clone().text();
    console.error("[generate] model upstream returned HTML", {
      url: response.url || String(input),
      status: response.status,
      statusText: response.statusText,
      contentType,
      contentLength: response.headers.get("content-length"),
      bodyLength: body.length,
      bodyPreview: body.slice(0, 1_000).replace(/\s+/g, " "),
    });
  }

  return response;
};

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  timeout: 290_000,
  maxRetries: 0,
  baseURL: "https://api.xyris.in/",
  defaultHeaders:{
    "User-Agent" : "Xyris-Gateway/1.0",
    "Origin": "https://api.xyris.in/",
    "anthropic-version": "2023-06-01"
  },
  fetch: modelFetch,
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

  let userMessageId: string | null = null;
  let assistantMessageId: string;
  try {
    const userMessage = await prisma.message.create({
      data: { projectId, role: "user", content: prompt, isError: false },
      select: { id: true },
    });
    userMessageId = userMessage.id;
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
    if (userMessageId) {
      await prisma.message.update({
        where: { id: userMessageId },
        data: { isError: true },
      });
    }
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
      const releaseFailedGeneration = async () => {
        await releaseReservation();
        await prisma.message.update({
          where: { id: userMessageId },
          data: { isError: true },
        });
      };
      const finishCanceled = async () => {
        await refundCharge("Refund: generation stopped");
        await releaseFailedGeneration();
        await prisma.message.updateMany({
          where: { id: assistantMessageId, status: { in: ["RUNNING", "CANCELED"] } },
          data: { status: "CANCELED", content: "Generation stopped.", isError: true },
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
        await releaseFailedGeneration();
        await prisma.message.update({
          where: { id: assistantMessageId },
          data: { status: "FAILED", content: message, isError: true },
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
        const completion = await anthropic.messages.create(
          {
            model,
            stream: true,
            max_tokens: maxOutputTokens,
            messages: [
              {
                role: "user",
                content: buildDesignPrompt(prompt, existingFrame?.htmlContent ?? undefined),
              },
            ],
          },
          { signal: upstreamController.signal }
        );

        for await (const event of completion) {
          if (event.type === "message_start") {
            outputTokens = event.message.usage.output_tokens;
            continue;
          }
          if (event.type === "message_delta") {
            outputTokens = event.usage.output_tokens;
            finishReason = event.delta.stop_reason ?? finishReason;
            continue;
          }
          if (event.type !== "content_block_delta" || event.delta.type !== "text_delta") continue;

          const delta = event.delta.text;
          if (!delta) continue;
          generatedHtml += delta;
          send({ type: "delta", html: delta });
        }

        settledBalance = await settleCharge(outputTokens);
        if (finishReason === "max_tokens" && creditLimited) {
          const message = "You are out of credits. Get more credits to continue.";
          await releaseFailedGeneration();
          await prisma.message.update({
            where: { id: assistantMessageId },
            data: { status: "FAILED", content: message, isError: true },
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
          console.error(`[generate:${reqId}] model call failed`,error);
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