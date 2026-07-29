import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { parseBody, CreateProjectSchema } from "@/lib/validation";
import { getDbUserId } from "@/lib/auth";

// Pagination bounds for the projects list. The default page size matches the
// previous fixed `take: 10`, so an unpaginated caller sees identical behavior.
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;

export async function GET(request: Request) {
    try {
        const { userId: clerkId } = await auth();
        if (!clerkId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Optional keyset pagination — fully backward compatible: with no query
        // params this returns the first `DEFAULT_PAGE_SIZE` newest projects, the
        // same shape/behavior as before. `?cursor=<projectId>&limit=<n>` fetches
        // the next page after that id. Cursor pagination (not skip/take) so it
        // stays stable as new projects are created between page loads.
        const url = new URL(request.url);
        const cursor = url.searchParams.get("cursor");
        const limitParam = Number(url.searchParams.get("limit"));
        const limit = Number.isFinite(limitParam) && limitParam > 0
            ? Math.min(Math.floor(limitParam), MAX_PAGE_SIZE)
            : DEFAULT_PAGE_SIZE;

        // Over-fetch by one to detect whether a further page exists without a
        // second count query.
        const rows = await prisma.project.findMany({
            where: { user: { is: { clerkId } } },
            take: limit + 1,
            ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                name: true,
                createdAt: true,
                _count: { select: { frames: true } },
            }
        });

        const hasMore = rows.length > limit;
        const projects = hasMore ? rows.slice(0, limit) : rows;

        const formattedProjects = projects.map(p => ({
            id: p.id,
            name: p.name,
            createdAt: p.createdAt.toISOString(),
            frameCount: p._count.frames,
        }));

        return NextResponse.json({
            success: true,
            data: formattedProjects,
            // Null when there's no further page. Existing clients that only read
            // `.data` are unaffected.
            nextCursor: hasMore ? projects[projects.length - 1].id : null,
        });
    } catch (error) {
        console.error("Error fetching projects:", error);
        return NextResponse.json({
            error: "Failed to fetch projects"
        }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const { userId, reason } = await getDbUserId();
        if (!userId) {
            return reason === "UNAUTHENTICATED"
                ? NextResponse.json({ error: "Unauthorized" }, { status: 401 })
                : NextResponse.json({ error: "Account not set up. Please refresh." }, { status: 403 });
        }

        const parsed = await parseBody(request, CreateProjectSchema);
        if (!parsed.ok) return parsed.response;

        const projectName = parsed.data.name || "Untitled Project";

        const project = await prisma.project.create({
            data: {
                userId,
                name: projectName
            },
            // Return only what the client needs for the redirect.
            select: { id: true, name: true, createdAt: true },
        });

        return NextResponse.json({
            success: true,
            data: project
        });
    } catch (error) {
        console.error("Error creating project:", error);
        return NextResponse.json({
            error: "Failed to create project"
        }, { status: 500 });
    }
}
