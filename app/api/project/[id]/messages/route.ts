/**
 * app/api/project/[id]/messages/route.ts
 *
 * GET  — load chat history for a project (called on canvas mount)
 * DELETE — clear all messages for a project
 */

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { loadProjectMessages, loadProjectMessagesPage, clearProjectMessages } from "@/features/chat/lib/chat-history";
import { getDbUserId } from "@/lib/auth";
import { isValidObjectId } from "@/lib/validation";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const { userId, reason } = await getDbUserId();
  if (!userId) {
    return reason === "UNAUTHENTICATED"
      ? NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      : NextResponse.json({ error: "Account not set up. Please refresh." }, { status: 403 });
  }

  // Guard the ObjectId shape before querying — a malformed id would otherwise
  // make Prisma throw a raw 500. A bad shape is treated as not-found.
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const project = await prisma.project.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  // Optional pagination for older-history back-fill. With no query params this
  // returns the newest 50 messages in `{ messages }` — identical to before, so
  // the canvas mount is unaffected. `?cursor=<messageId>&limit=<n>` returns the
  // page of older messages before that cursor, adding `nextCursor`.
  const url = new URL(req.url);
  const cursor = url.searchParams.get("cursor");
  const limitParam = Number(url.searchParams.get("limit"));
  const isPaged = cursor !== null || Number.isFinite(limitParam);

  if (!isPaged) {
    const messages = await loadProjectMessages(id, 50);
    return NextResponse.json({ messages });
  }

  const { messages, nextCursor } = await loadProjectMessagesPage({
    projectId: id,
    cursor,
    limit: Number.isFinite(limitParam) && limitParam > 0 ? Math.floor(limitParam) : 50,
  });
  return NextResponse.json({ messages, nextCursor });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const { userId, reason } = await getDbUserId();
  if (!userId) {
    return reason === "UNAUTHENTICATED"
      ? NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      : NextResponse.json({ error: "Account not set up. Please refresh." }, { status: 403 });
  }

  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const project = await prisma.project.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  await clearProjectMessages(id);
  return NextResponse.json({ ok: true });
}
