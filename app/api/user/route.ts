/**
 * app/api/user/route.ts
 *
 * GET   — return current user's profile from DB (name, email, plan)
 * PATCH — update display name in DB
 */

import { NextRequest, NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { getDbUserId } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { parseBody, NameSchema } from "@/lib/validation";
import { PLAN_CREDITS, syncClerkUser } from "@/features/credits/lib/credits";

const userProfileSelect = {
  name: true,
  email: true,
  plan: true,
  credits: true,
  creditsResetAt: true,
} as const;

export async function GET() {
  const { userId: clerkId } = await auth();
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let user = await prisma.user.findUnique({
    where: { clerkId },
    select: userProfileSelect,
  });

  if (!user) {
    const clerkUser = await currentUser();
    const email = clerkUser?.emailAddresses[0]?.emailAddress;
    if (!email) return NextResponse.json({ error: "User not found" }, { status: 404 });

    user = await syncClerkUser({
      clerkId,
      email,
      name: [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(" ") || null,
    });
  }

  // Single source of truth for user + credit state. Previously split across
  // /api/user and /api/user/credits, which fetched the same plan/credits twice
  // with different cache lifetimes and could disagree after a generation.
  return NextResponse.json({
    user: {
      name: user.name,
      email: user.email,
      plan: user.plan,
      credits: user.credits,
      maxCredits: PLAN_CREDITS[user.plan],
      creditsResetAt: user.creditsResetAt,
      canGenerate: user.credits > 0,
      canEdit: user.credits > 0,
    },
  });
}

export async function PATCH(req: NextRequest) {
  const { userId } = await getDbUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = await parseBody(req, NameSchema);
  if (!parsed.ok) return parsed.response;
  const { name } = parsed.data;

  // Guard the missing-row case even though getDbUserId provisions lazily:
  // a bare update on a not-yet-created row throws Prisma P2025, which would
  // otherwise surface as an unhandled 500 and leak a Prisma stack. A guarded
  // updateMany returns count === 0 instead, which we map to a clean 404 —
  // consistent with PATCH /api/project/[id].
  const result = await prisma.user.updateMany({
    where: { id: userId },
    data: { name },
  });

  if (result.count === 0) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const updated = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true, plan: true },
  });

  return NextResponse.json({ ok: true, user: updated });
}