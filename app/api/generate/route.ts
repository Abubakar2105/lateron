/**
 * app/api/generate/route.ts
 *
 * Adds a prompt limit check: if the project already has MAX_USER_MESSAGES_PER_PROJECT
 * user messages, generation is blocked with a PROMPT_LIMIT error before any
 * credits are touched.
 */

import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import prisma from "@/lib/prisma";
import { deductCredits, refundCredits, buildCreditInfo } from "@/features/credits/lib/credits";
import {
  saveMessagePair,
  MAX_USER_MESSAGES_PER_PROJECT,
} from "@/features/chat/lib/chat-history";
import { buildImagePrompt } from "@/lib/prompt";
import {
  isCloudinaryConfigured,
  uploadFrameImage,
  deleteFrameImage,
  loadImageBytes,
} from "@/lib/cloudinary";
import { parseBody } from "@/lib/validation";
import { z } from "zod";
import OpenAI, { RateLimitError } from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  // Kept under the 300s Vercel function limit so a slow generation times out
  // through our catch/refund path rather than being hard-killed by the platform
  // (which would leave the credit deducted with no refund).
  timeout: 290_000,
  maxRetries: 0,
  baseURL:"https://example.invalid"
});

// Image generation goes straight to the image model via the Images API
// (images.generate / images.edit). We deliberately do NOT route through a
// text/orchestration model: the proxies used here expose text-only chat and
// have no image-generation tool, so a text model returns a prose "here's a
// prompt you could use" instead of actual pixels.
const IMAGE_MODEL = "gpt-image-2";
const IMAGE_SIZE = "1024x1024";

// Hobby plan caps serverless functions at 300s. Keep at the max so long image
// generations have as much headroom as the plan allows.
export const maxDuration = 300;
export const runtime = "nodejs";


const MAX_REFERENCE_IMAGE_CHARS = 4 * 1024 * 1024;

const OBJECT_ID = /^[a-f0-9]{24}$/i;

const GenerateSchema = z.object({
  prompt: z.string().trim().min(1, "prompt is required").max(2000),
  projectId: z.string().regex(OBJECT_ID, "invalid projectId"),
  referenceImages: z
    .array(
      z
        .string()
        .max(MAX_REFERENCE_IMAGE_CHARS, "reference image too large")
        .refine((s) => s.startsWith("data:image/"), "reference image must be a data:image/ URL")
    )
    // A single reference image per edit. gpt-image-2 edits from one base image;
    // more just inflates the (rate-limited, billed) request.
    .max(1, "only one reference image is allowed")
    .optional()
    .default([]),
  editFrameId: z.string().min(1).optional(),
  // Canvas position for a new frame. The client already computes this for its
  // optimistic temp frame, so it sends it here to save a server-side frame.count
  // round-trip. Purely presentational (the user can drag the frame anyway), so
  // trusting the client is fine. Falls back to a server count if omitted.
  x: z.number().optional(),
  y: z.number().optional(),
});

export async function POST(req: NextRequest) {
  const { getUser, isAuthenticated } = getKindeServerSession();
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const kindeUser = await getUser();
  if (!kindeUser?.id) {
    return NextResponse.json({ error: "Invalid session" }, { status: 401 });
  }

  const parsed = await parseBody(req, GenerateSchema);
  if (!parsed.ok) return parsed.response;

  const { prompt, projectId, referenceImages, editFrameId, x: clientX, y: clientY } = parsed.data;

  const operation = editFrameId ? "EDIT" : "GENERATE";

  // Correlation id for this request. Logged with every server-side error line
  // below AND echoed to the client in the error payload, so a user's support
  // report ("generation failed, ref f3a9c1") maps to exactly one log entry.
  // Short (8 hex chars) — enough to be unique within the log retention window
  // without being unwieldy for a user to read back.
  const reqId = randomUUID().slice(0, 8);
  const [dbUser, project, existingFrame] =
    await Promise.all([
      prisma.user.findUnique({
        where: { kindeId: kindeUser.id },
        select: { id: true, plan: true, credits: true, creditsResetAt: true },
      }),
      prisma.project.findFirst({
        where: { id: projectId },
        select: { id: true, userId: true, operationCount: true },
      }),
      editFrameId
        ? prisma.frame.findFirst({
            where: { id: editFrameId, projectId },
            select: { imageUrl: true, publicId: true },
          })
        : Promise.resolve(null),
    ]);

  if (!dbUser) {
    return NextResponse.json({ error: "Account not set up. Please refresh." }, { status: 403 });
  }
  if (!project || project.userId !== dbUser.id) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  if (editFrameId && !existingFrame) {
    return NextResponse.json({ error: "Frame to edit not found" }, { status: 404 });
  }
  const editBaseImage: string | null = existingFrame?.imageUrl ?? null;
  const editExistingPublicId: string | null = existingFrame?.publicId ?? null;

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
    } catch (err) {
      console.error("[generate] failed to release prompt-limit reservation", err);
    }
  };

  const deductResult = await deductCredits({
    userId: dbUser.id,
    operation,
    description: `${operation}: ${prompt.slice(0, 80)}`,
    frameId: editFrameId,
    prefetched: { plan: dbUser.plan, credits: dbUser.credits },
  });

  if (!deductResult.ok) {
    await releaseReservation();
    return NextResponse.json(
      {
        error: deductResult.reason === "NO_PLAN"
          ? "Upgrade your plan to start generating designs."
          : "Not enough credits. Please upgrade your plan.",
        reason: deductResult.reason,
        balance: deductResult.balance,
      },
      { status: deductResult.reason === "NO_PLAN" ? 403 : 402 }
    );
  }

  // No conversation history is fed to the model: gpt-image-2 renders from the
  // current prompt (plus a base/reference image on edits) only. The prompt is
  // built standalone from this request.
  const finalPrompt = buildImagePrompt(prompt);

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (obj: unknown) =>
        controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));

      let imageBase64: string | null = null;
      // Native Responses multi-turn refs no longer apply (Images API is
      // stateless). Kept as null so the existing persistence code below still
      // writes the Frame's imageCallId/responseId columns without special-casing.
      const newImageCallId: string | null = null;
      const newResponseId: string | null = null;

      // Normalize a source image (a stored Cloudinary frame URL or an inline
      // data: URL) to a base64 `data:image/png;base64,...` string. We send this
      // in the JSON generate body rather than as a multipart file: this proxy's
      // /images/edits (multipart) endpoint rejects our requests, but its
      // /images/generations (JSON) endpoint works, so we route edits through
      // generate with the source passed as a reference image string.
      const toDataUrl = async (img: string): Promise<string> => {
        if (img.startsWith("data:")) return img;
        const buf = await loadImageBytes(img); // Cloudinary/SSRF-guarded fetch
        return `data:image/png;base64,${buf.toString("base64")}`;
      };

      // Extract the b64 payload from an Images API result.
      const b64FromResult = (data: OpenAI.Images.ImagesResponse | undefined | null): string | null =>
        data?.data?.[0]?.b64_json ?? null;

      // One blocking, JSON-only generate call. `referenceUrl` is the source
      // image (frame pixels or a user-attached reference) as a data URL, or
      // null for a fresh text-only generate.
      const runImage = async (referenceUrl: string | null): Promise<string> => {
        const body: Record<string, unknown> = {
          model: IMAGE_MODEL,
          prompt: finalPrompt,
          size: IMAGE_SIZE,
        };
        // Pass the source as a reference image on the JSON generate call. The
        // proxy accepts image-to-image this way; the multipart /images/edits
        // path does not. Cast because the typed SDK generate body has no image
        // field — the proxy reads it as a base64 data-URL string.
        if (referenceUrl) body.image = referenceUrl;

        const res = (await openai.images.generate(
          body as unknown as OpenAI.Images.ImageGenerateParams
        )) as OpenAI.Images.ImagesResponse;

        const b64 = b64FromResult(res);
        if (!b64) throw new Error("No image returned from image request");
        return b64;
      };

      try {
        const referenceImage = referenceImages.length > 0 ? referenceImages[0] : null;
        // A user-attached reference OR the pixels of the frame being edited
        // become the reference image for a generate call. A new frame with no
        // reference is a pure text-to-image generate.
        const baseSource = referenceImage ?? editBaseImage;
        const referenceUrl = baseSource ? await toDataUrl(baseSource) : null;

        imageBase64 = await runImage(referenceUrl);

        if (!imageBase64) throw new Error("No image returned from OpenAI");
      } catch (error: unknown) {
        const errMessage = error instanceof Error ? error.message : String(error);
        await refundCredits({
          userId: dbUser.id,
          operation,
          description: `Refund: ${errMessage.slice(0, 80) || "generation failed"}`,
          frameId: editFrameId,
        });
        await releaseReservation();

        if (error instanceof RateLimitError) {
          const retryAfter = Number(error.headers?.get?.("retry-after")) || null;
          console.warn(`[generate:${reqId}] OpenAI rate limited`, { userId: dbUser.id, projectId, operation, retryAfter });
          send({
            type: "error",
            success: false,
            refunded: true,
            rateLimited: true,
            retryAfter,
            reqId,
            error: "The image service is busy right now. Your credit was refunded — please try again in a moment.",
          });
          controller.close();
          return;
        }

        console.error(`[generate:${reqId}] OpenAI call failed`, { userId: dbUser.id, projectId, operation, editFrameId }, error);
        send({ type: "error", success: false, refunded: true, reqId, error: `Image generation failed. Credits refunded. (ref ${reqId})` });
        controller.close();
        return;
      }
      try {
        const needsCountFallback = !editFrameId && clientX == null;
        const useCloudinary = isCloudinaryConfigured();
        const [existingFramesCount, stored] = await Promise.all([
          needsCountFallback
            ? prisma.frame.count({ where: { projectId } })
            : Promise.resolve(0),
          useCloudinary
            ? uploadFrameImage(imageBase64)
            : Promise.resolve({
                url: `data:image/png;base64,${imageBase64}`,
                publicId: null as string | null,
              }),
        ]);

        const { url: imageUrl, publicId } = stored;

        let frame;
        if (editFrameId) {
          frame = await prisma.frame.update({
            where: { id: editFrameId },
        
            data: { imageUrl, publicId, imageCallId: newImageCallId, responseId: newResponseId },
          });
          // The edit overwrote the frame's image. Best-effort delete the old
          // Cloudinary asset so replaced images don't accumulate. No-op for
          // legacy frames (null publicId).
          if (editExistingPublicId && editExistingPublicId !== publicId) {
            deleteFrameImage(editExistingPublicId).catch(() => {});
          }
        } else {
          const col = existingFramesCount % 3;
          const row = Math.floor(existingFramesCount / 3);
          const x = clientX ?? 50 + col * 600;
          const y = clientY ?? 50 + row * 420;
          frame = await prisma.frame.create({
            data: {
              projectId,
              title: prompt.slice(0, 100),
              imageUrl,
              publicId,
              x,
              y,
              // Always null now: the stateless Images API has no call/response
              // ids to chain. Columns kept so the schema is unchanged; edits
              // re-send the frame's pixels as the base image instead.
              imageCallId: newImageCallId,
              responseId: newResponseId,
            },
          });
        }

        await saveMessagePair({
          projectId,
          userContent: prompt,
          assistantContent: editFrameId ? "Design updated." : "Here is your generated design.",
          frameId: frame.id,
        });

        // Build the credit payload from values we already hold: plan/
        // creditsResetAt from the batched user read, and the authoritative
        // post-deduct balance from deductCredits. Avoids a third User read.
        const creditInfo = buildCreditInfo({
          id: dbUser.id,
          plan: dbUser.plan,
          credits: deductResult.balance,
          creditsResetAt: dbUser.creditsResetAt,
        });

        send({
          type: "done",
          success: true,
          finalId: frame.id,
          imageUrl,
          x: frame.x,
          y: frame.y,
          credits: creditInfo,
          // project.operationCount at preflight == the non-error user-message
          // count; the reservation reserved one more slot, and saveMessagePair
          // just wrote that user message. So the new total is operationCount + 1.
          promptCount: project.operationCount + 1,
          promptLimit: MAX_USER_MESSAGES_PER_PROJECT,
        });
        controller.close();
      } catch (error: unknown) {
        // The image was generated and paid for, but saving it failed. Do NOT
        // refund (we were billed). Log loudly so the paid-but-unsaved image can
        // be recovered rather than silently costing money for nothing.
        console.error(`[generate:${reqId}] persistence failed AFTER successful paid generation`, { userId: dbUser.id, projectId, operation, editFrameId }, error);
        // The message pair wasn't saved (saveMessagePair is a single bulk write),
        // so release the reserved slot to keep operationCount aligned with the
        // true message count. The paid image is intentionally NOT refunded.
        await releaseReservation();
        send({
          type: "error",
          success: false,
          reqId,
          error: `Your design was generated but could not be saved. Please contact support if this persists. (ref ${reqId})`,
        });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
    },
  });
}
