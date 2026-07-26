/**
 * app/(routes)/project/[id]/page.tsx
 *
 * Server Component. Verifies ownership and fetches the project + its chat
 * history in a single ownership-scoped query on the server, then hands the
 * payload to the client canvas shell which seeds the React Query cache. This
 * replaces the previous fully-client page whose data waterfall was:
 *   loading.tsx spinner → bundle mount → in-component spinner → client fetch.
 * Now the canvas hydrates with data on first paint. (App H2 + M4)
 *
 * The DB user row is provisioned lazily via getDbUserId (Clerk), not here.
 */

import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { getDbUserId } from "@/lib/auth";
import { isValidObjectId } from "@/lib/validation";
import { loadProjectMessages } from "@/features/chat/lib/chat-history";
import ProjectCanvasShell from "./_common/canvas-shell";

// Ownership is resolved per-request from the session, so this route can't be
// statically cached.
export const dynamic = "force-dynamic";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { userId } = await getDbUserId();
  // No authenticated DB user, or a malformed id shape → treat as not found
  // rather than leaking a distinct 401/403 for a resource-scoped page.
  if (!userId || !isValidObjectId(id)) notFound();

  // One ownership-scoped query for the project + frames. Messages fold into the
  // same server round-trip via loadProjectMessages (M4) — same select the API
  // route uses, internal fields (userId, thumbnailPublicId) omitted.
  const [project, messages] = await Promise.all([
    prisma.project.findFirst({
      where: { id, userId },
      select: {
        id: true,
        name: true,
        thumbnail: true,
        createdAt: true,
        frames: {
          select: {
            id: true,
            title: true,
            imageUrl: true,
            x: true,
            y: true,
            displayW: true,
            displayH: true,
            createdAt: true,
          },
        },
      },
    }),
    loadProjectMessages(id, 50),
  ]);

  if (!project) notFound();

  // Serialize Date fields to strings — the client shell's ScreenImage mapping
  // and React Query cache expect the same ISO-string shape the API returns.
  const initialProject = {
    id: project.id,
    name: project.name,
    thumbnail: project.thumbnail ?? null,
    createdAt: project.createdAt.toISOString(),
    frames: project.frames.map((f) => ({
      id: f.id,
      title: f.title,
      imageUrl: f.imageUrl,
      x: f.x,
      y: f.y,
      displayW: f.displayW,
      displayH: f.displayH,
      createdAt: f.createdAt?.toISOString(),
    })),
  };

  const initialMessages = messages.map((m) => ({
    id: m.id,
    role: m.role as "user" | "assistant",
    content: m.content,
    createdAt: m.createdAt.toISOString(),
    isError: m.isError,
    frameId: m.frameId ?? null,
  }));

  return (
    <ProjectCanvasShell
      projectId={id}
      initialProject={initialProject}
      initialMessages={initialMessages}
    />
  );
}
