/**
 * app/api/project/[id]/messages/route.ts
 *
 * GET  — load chat history for a project (called on canvas mount)
 * DELETE — clear all messages for a project
 */

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { clearProjectMessages, MAX_MESSAGE_PAGE_SIZE } from "@/features/chat/lib/chat-history";
import { getDbUserId } from "@/lib/auth";
import { isValidObjectId } from "@/lib/validation";

const messageSelect = {
  id: true,
  role: true,
  content: true,
  frameId: true,
  isError: true,
  createdAt: true,
} as const;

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

  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const url = new URL(req.url);
  const cursor = url.searchParams.get("cursor");
  const limitParam = Number(url.searchParams.get("limit"));
  const isPaged = cursor !== null || Number.isFinite(limitParam);
  const limit = isPaged
    ? Math.min(
        Math.max(1, Number.isFinite(limitParam) && limitParam > 0 ? Math.floor(limitParam) : 50),
        MAX_MESSAGE_PAGE_SIZE
      )
    : 50;

  const project = await prisma.project.findFirst({
    where: { id, userId },
    select: {
      messages: {
        where: { isError: false },
        orderBy: { createdAt: "desc" },
        take: isPaged ? limit + 1 : limit,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        select: messageSelect,
      },
    },
  });

  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const hasMore = isPaged && project.messages.length > limit;
  const page = hasMore ? project.messages.slice(0, limit) : project.messages;
  const nextCursor = hasMore ? page[page.length - 1].id : null;
  const messages = page.reverse();

  return isPaged
    ? NextResponse.json({ messages, nextCursor })
    : NextResponse.json({ messages });
}

export async function DELETE(
  _req: NextRequest,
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
