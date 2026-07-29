import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { parseBody, NameSchema } from "@/lib/validation";
import { getDbUserId } from "@/lib/auth";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const [{ id }, { userId: clerkId }] = await Promise.all([params, auth()]);
    if (!clerkId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const project = await prisma.project.findFirst({
      where: { id, user: { is: { clerkId } } },
      select: {
        id: true,
        name: true,
        createdAt: true,
        frames: {
          select: {
            id: true,
            title: true,
            htmlContent: true,
            viewport: true,
            width: true,
            height: true,
            x: true,
            y: true,
            displayW: true,
            displayH: true,
            createdAt: true,
          },
        },
      },
    });
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    return NextResponse.json(project);
  } catch (error) {
    console.error("Error fetching project:", error);
    return NextResponse.json({ error: "Failed to fetch project" }, { status: 500 });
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
    const result = await prisma.project.updateMany({
      where: { id, userId },
      data: { name: parsed.data.name },
    });
    if (result.count === 0) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error renaming project:", error);
    return NextResponse.json({ error: "Failed to rename project" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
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
    const result = await prisma.project.deleteMany({ where: { id, userId } });
    if (result.count === 0) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting project:", error);
    return NextResponse.json({ error: "Failed to delete project" }, { status: 500 });
  }
}
