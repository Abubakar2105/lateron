import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { parseBody, NameSchema } from "@/lib/validation";
import { deleteFrameImage } from "@/lib/cloudinary";
import { getDbUserId } from "@/lib/auth";

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const { userId, reason } = await getDbUserId();
        if (!userId) {
            return reason === "UNAUTHENTICATED"
                ? NextResponse.json({ error: "Unauthorized" }, { status: 401 })
                : NextResponse.json({ error: "Account not set up. Please refresh." }, { status: 403 });
        }

        const project = await prisma.project.findFirst({
            where: { id, userId },
            // Explicit select: return only what the client renders. Internal
            // fields (userId, thumbnailPublicId — a Cloudinary handle with no
            // client use) are deliberately omitted so they never leave the API.
            // The canvas needs the full-res imageUrl + geometry, but not each
            // frame's list thumbnailUrl.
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
        });

        if (!project) {
            return NextResponse.json(
                { error: "Project not found" },
                { status: 404 }
            );
        }
        return NextResponse.json(project);
    } catch (error) {
        console.error("Error fetching project:", error);
        return NextResponse.json(
            { error: "Failed to fetch project" },
            { status: 500 }
        );
    }
}

export async function PATCH(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const { userId, reason } = await getDbUserId();
        if (!userId) {
            return reason === "UNAUTHENTICATED"
                ? NextResponse.json({ error: "Unauthorized" }, { status: 401 })
                : NextResponse.json({ error: "Account not set up. Please refresh." }, { status: 403 });
        }

        const parsed = await parseBody(request, NameSchema);
        if (!parsed.ok) return parsed.response;
        const { name } = parsed.data;

        // Single guarded write: the ownership filter and the update run as one
        // query. count === 0 means the project either doesn't exist or isn't
        // this user's — both surface as 404, same as the prior findFirst guard.
        const result = await prisma.project.updateMany({
            where: { id, userId },
            data: { name },
        });

        if (result.count === 0) return NextResponse.json({ error: "Project not found" }, { status: 404 });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error renaming project:", error);
        return NextResponse.json({ error: "Failed to rename project" }, { status: 500 });
    }
}

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const { userId, reason } = await getDbUserId();
        if (!userId) {
            return reason === "UNAUTHENTICATED"
                ? NextResponse.json({ error: "Unauthorized" }, { status: 401 })
                : NextResponse.json({ error: "Account not set up. Please refresh." }, { status: 403 });
        }

        // Collect the frames' Cloudinary public ids BEFORE deleting so the DB
        // cascade doesn't orphan the stored assets. Scoped through the owned
        // project, so this never leaks another user's frames. Legacy frames
        // (null publicId) are skipped by deleteFrameImage.
        const owned = await prisma.project.findFirst({
            where: { id, userId },
            select: {
                thumbnailPublicId: true,
                frames: { select: { publicId: true } },
            },
        });

        if (!owned) return NextResponse.json({ error: "Project not found" }, { status: 404 });

        // Single guarded delete: ownership filter + delete in one query. Frames
        // and messages cascade via the schema's onDelete: Cascade relations.
        await prisma.project.deleteMany({ where: { id, userId } });

        // Best-effort asset cleanup after the DB delete succeeds. deleteFrameImage
        // never throws, so a Cloudinary hiccup can't fail the user's delete — it
        // just leaves an orphaned asset to be swept later. Includes the project's
        // own canvas-snapshot thumbnail alongside each frame's full-res asset.
        await Promise.all([
            deleteFrameImage(owned.thumbnailPublicId),
            ...owned.frames.map((f) => deleteFrameImage(f.publicId)),
        ]);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error deleting project:", error);
        return NextResponse.json({ error: "Failed to delete project" }, { status: 500 });
    }
}
