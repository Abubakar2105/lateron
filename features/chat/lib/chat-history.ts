/**
 * lib/chat-history.ts
 */

import prisma from "@/lib/prisma";

export const CONTEXT_WINDOW = 10;
export const MAX_STORED_PER_PROJECT = 200;

// ─── Per-project operation limit ──────────────────────────────────────────────
// Each generate AND each edit writes one user message, so counting user messages
// counts total billable operations on the project. When a user hits this many,
// further generation/editing is blocked and they must create a new project.
// (Edits count toward the cap even though they don't add a new frame.)
export const MAX_USER_MESSAGES_PER_PROJECT = 10;

export interface PersistedMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  frameId?: string | null;
  isError: boolean;
  createdAt: Date;
}

export interface ModelMessage {
  role: "user" | "assistant";
  content: string;
}

// ─── Load history ─────────────────────────────────────────────────────────────

export async function loadProjectMessages(
  projectId: string,
  limit = 50
): Promise<PersistedMessage[]> {
  const rows = await prisma.message.findMany({
    where: { projectId, isError: false },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: { id: true, role: true, content: true, frameId: true, isError: true, createdAt: true },
  });
  return rows.reverse() as PersistedMessage[];
}

export const MAX_MESSAGE_PAGE_SIZE = 100;

/**
 * Cursor-paginated variant for older-history back-fill. Loads the page of
 * messages OLDER than `cursor` (a message id), newest-first internally then
 * returned oldest-first like loadProjectMessages. `nextCursor` is the id to pass
 * to fetch the next (older) page, or null when the history is exhausted. The
 * default (no cursor) returns the newest `limit` messages — same set as
 * loadProjectMessages — so the unpaginated caller is unaffected.
 */
export async function loadProjectMessagesPage(params: {
  projectId: string;
  limit?: number;
  cursor?: string | null;
}): Promise<{ messages: PersistedMessage[]; nextCursor: string | null }> {
  const { projectId, cursor } = params;
  const limit = Math.min(Math.max(1, params.limit ?? 50), MAX_MESSAGE_PAGE_SIZE);

  const rows = await prisma.message.findMany({
    where: { projectId, isError: false },
    orderBy: { createdAt: "desc" },
    take: limit + 1, // over-fetch by one to detect a further (older) page
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: { id: true, role: true, content: true, frameId: true, isError: true, createdAt: true },
  });

  const hasMore = rows.length > limit;
  const page = (hasMore ? rows.slice(0, limit) : rows) as PersistedMessage[];
  // The cursor is the OLDEST message in this page (last, since desc order).
  const nextCursor = hasMore ? page[page.length - 1].id : null;
  return { messages: page.reverse(), nextCursor };
}

// ─── Count user messages only ─────────────────────────────────────────────────

export async function countUserMessages(projectId: string): Promise<number> {
  return prisma.message.count({
    where: { projectId, role: "user", isError: false },
  });
}

// ─── Save messages ────────────────────────────────────────────────────────────

export async function saveMessage(params: {
  projectId: string;
  role: "user" | "assistant";
  content: string;
  frameId?: string;
  isError?: boolean;
}): Promise<PersistedMessage> {
  const msg = await prisma.message.create({
    data: {
      projectId: params.projectId,
      role: params.role,
      content: params.content,
      frameId: params.frameId ?? null,
      isError: params.isError ?? false,
    },
    select: { id: true, role: true, content: true, frameId: true, isError: true, createdAt: true },
  });
  pruneOldMessages(params.projectId).catch(console.error);
  return msg as PersistedMessage;
}

export async function saveMessagePair(params: {
  projectId: string;
  userContent: string;
  assistantContent: string;
  frameId?: string;
}): Promise<void> {
  await prisma.message.createMany({
    data: [
      { projectId: params.projectId, role: "user", content: params.userContent, isError: false },
      { projectId: params.projectId, role: "assistant", content: params.assistantContent, frameId: params.frameId ?? null, isError: false },
    ],
  });
  pruneOldMessages(params.projectId).catch(console.error);
}

// ─── Build model context ──────────────────────────────────────────────────────

export async function buildModelContext(projectId: string): Promise<ModelMessage[]> {
  const rows = await prisma.message.findMany({
    where: { projectId, isError: false },
    orderBy: { createdAt: "desc" },
    take: CONTEXT_WINDOW,
    select: { role: true, content: true },
  });
  return rows.reverse().map((r) => ({ role: r.role as "user" | "assistant", content: r.content }));
}

// ─── Prune ────────────────────────────────────────────────────────────────────

// Pruning only matters once a project crosses MAX_STORED_PER_PROJECT (200). In
// practice a project accrues 2 messages per generation and is far below that,
// so running a `count` on every single save is almost always wasted work.
// Sample ~5% of saves: the cap is a soft bound (we tolerate drifting slightly
// over 200 between checks), and over many saves the prune still fires reliably.
const PRUNE_SAMPLE_RATE = 0.05;

async function pruneOldMessages(projectId: string): Promise<void> {
  if (Math.random() > PRUNE_SAMPLE_RATE) return;
  const count = await prisma.message.count({ where: { projectId } });
  if (count <= MAX_STORED_PER_PROJECT) return;
  const toDelete = await prisma.message.findMany({
    where: { projectId },
    orderBy: { createdAt: "asc" },
    take: count - MAX_STORED_PER_PROJECT,
    select: { id: true },
  });
  if (toDelete.length === 0) return;
  await prisma.message.deleteMany({ where: { id: { in: toDelete.map((m) => m.id) } } });
}

export async function clearProjectMessages(projectId: string): Promise<void> {
  // Clearing the history removes all user messages, so reset the prompt-limit
  // reservation counter too — otherwise operationCount would stay pinned at the
  // old total and the project would read as "at cap" with no messages to show.
  await prisma.$transaction([
    prisma.message.deleteMany({ where: { projectId } }),
    prisma.project.updateMany({ where: { id: projectId }, data: { operationCount: 0 } }),
  ]);
}