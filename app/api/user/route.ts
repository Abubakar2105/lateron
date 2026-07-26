/**
 * app/api/user/route.ts
 *
 * GET   — return current user's profile from DB (name, email, plan)
 * PATCH — update display name in DB
 */

import { NextRequest, NextResponse } from "next/server";
import { getDbUserId } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { parseBody, NameSchema } from "@/lib/validation";
import { PLAN_CREDITS, CREDIT_COST } from "@/features/credits/lib/credits";

export async function GET() {
  const { userId } = await getDbUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true, plan: true, credits: true, creditsResetAt: true },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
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
      canGenerate: user.plan !== "FREE" && user.credits >= CREDIT_COST.GENERATE,
      canEdit: user.plan !== "FREE" && user.credits >= CREDIT_COST.EDIT,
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