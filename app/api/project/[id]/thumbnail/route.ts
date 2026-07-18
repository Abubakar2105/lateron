/**
 * app/api/project/[id]/thumbnail/route.ts
 *
 * POST — store a project's dashboard preview.
 *
 * The client captures a snapshot of the canvas viewport (html-to-image) after a
 * generation and posts it here as a data URL. We upload it to Cloudinary and
 * store the delivery URL + public id on the Project. Best-effort: the thumbnail
 * is non-critical, so any failure returns a soft error the client ignores.
 *
 * Ownership is enforced the same way as the sibling project routes: resolve the
 * DB user, then scope every write by { id, userId } so one user can never write
 * a preview onto another user's project.
 */

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getDbUserId } from "@/lib/auth";
import { isValidObjectId } from "@/lib/validation";
import {
  isCloudinaryConfigured,
  uploadProjectThumbnail,
  deleteFrameImage,
} from "@/lib/cloudinary";

export const runtime = "nodejs";

// The capture is a downscaled JPEG/PNG data URL; cap the request so a client
// can't post an unbounded blob. ~6MB of base64 is generous for an 800px capture.
const MAX_THUMBNAIL_CHARS = 6 * 1024 * 1024;

export async function POST(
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

  // Without Cloudinary (local dev) there's nowhere to put the snapshot — the
  // dashboard just shows a placeholder. Not an error; nothing to do.
  if (!isCloudinaryConfigured()) {
    return NextResponse.json({ ok: false, skipped: "cloudinary-not-configured" });
  }

  let body: { dataUrl?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const dataUrl = body?.dataUrl;
  if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) {
    return NextResponse.json({ error: "Invalid image" }, { status: 400 });
  }
  if (dataUrl.length > MAX_THUMBNAIL_CHARS) {
    return NextResponse.json({ error: "Image too large" }, { status: 413 });
  }

  // Confirm ownership and grab any existing thumbnail (to clean up) in one read.
  const project = await prisma.project.findFirst({
    where: { id, userId },
    select: { id: true, thumbnailPublicId: true },
  });
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  try {
    const { url, publicId } = await uploadProjectThumbnail(dataUrl);

    await prisma.project.updateMany({
      where: { id, userId },
      data: { thumbnail: url, thumbnailPublicId: publicId },
    });

    // Best-effort delete of any previous snapshot so they don't accumulate.
    if (project.thumbnailPublicId && project.thumbnailPublicId !== publicId) {
      deleteFrameImage(project.thumbnailPublicId).catch(() => {});
    }

    return NextResponse.json({ ok: true, thumbnail: url });
  } catch (error) {
    // Non-critical: log and return a soft error. The client never surfaces this.
    console.error("[project/thumbnail] upload failed:", error);
    return NextResponse.json({ ok: false, error: "Thumbnail upload failed" }, { status: 502 });
  }
}
