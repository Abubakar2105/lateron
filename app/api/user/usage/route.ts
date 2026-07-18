/**
 * app/api/user/usage/route.ts
 *
 * Returns:
 *  - Current credit balance + plan info
 *  - Last 30 days of credit spend bucketed by day
 *  - Totals for generates vs edits this month
 */

import { NextResponse } from "next/server";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import  prisma  from "@/lib/prisma";
import { PLAN_CREDITS, CREDIT_COST } from "@/features/credits/lib/credits";

export async function GET() {
  const { getUser, isAuthenticated } = getKindeServerSession();

  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const kindeUser = await getUser();
  if (!kindeUser?.id) {
    return NextResponse.json({ error: "Invalid session" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { kindeId: kindeUser.id },
    select: {
      id: true,
      plan: true,
      credits: true,
      creditsResetAt: true,
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  // ── Pull last 30 days of debit transactions ────────────────────────────────
  const since = new Date();
  since.setDate(since.getDate() - 29); // 30 days inclusive
  since.setHours(0, 0, 0, 0);

  const transactions = await prisma.transaction.findMany({
    where: {
      userId: user.id,
      createdAt: { gte: since },
      // Include REFUND alongside the debit types so failed generations, which
      // write a GENERATE/EDIT debit *and* a matching REFUND, net back out to
      // zero spend instead of counting the debit that was already returned.
      type: { in: ["GENERATE", "EDIT", "REFUND"] },
    },
    select: {
      type: true,
      amount: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
  });

  // ── Build 30-day bucket array ──────────────────────────────────────────────
  // Each entry: { date: "Jul 12", spend: 0, generates: 0, edits: 0 }
  const buckets: Record<string, { date: string; spend: number; generates: number; edits: number }> = {};

  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const key = d.toISOString().slice(0, 10); // "2025-07-12"
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    buckets[key] = { date: label, spend: 0, generates: 0, edits: 0 };
  }

  let totalGenerates = 0;
  let totalEdits = 0;

  for (const tx of transactions) {
    const key = tx.createdAt.toISOString().slice(0, 10);
    if (!buckets[key]) continue;

    if (tx.type === "REFUND") {
      // A refund reverses a prior debit. Undo its spend and the operation
      // count so a failed generation nets to zero. The refunded amount encodes
      // which operation it was: 1.0 = GENERATE, 0.5 = EDIT (see CREDIT_COST).
      buckets[key].spend -= tx.amount;
      if (tx.amount >= CREDIT_COST.GENERATE) {
        buckets[key].generates -= 1;
        totalGenerates -= 1;
      } else {
        buckets[key].edits -= 1;
        totalEdits -= 1;
      }
      continue;
    }

    const cost = Math.abs(tx.amount);
    buckets[key].spend += cost;
    if (tx.type === "GENERATE") {
      buckets[key].generates += 1;
      totalGenerates += 1;
    } else {
      buckets[key].edits += 1;
      totalEdits += 1;
    }
  }

  // Refunds can arrive in a different day-bucket than their debit if the clock
  // crosses midnight between deduct and refund; clamp so nothing reads negative.
  for (const b of Object.values(buckets)) {
    b.spend = Math.max(0, b.spend);
    b.generates = Math.max(0, b.generates);
    b.edits = Math.max(0, b.edits);
  }
  totalGenerates = Math.max(0, totalGenerates);
  totalEdits = Math.max(0, totalEdits);

  const chartData = Object.values(buckets);

  const maxCredits = PLAN_CREDITS[user.plan];
  // Credits accumulate (renewals add, never reset), so balance can exceed the
  // plan grant — "used" can no longer be derived as (grant - balance). Report
  // actual spend from the 30-day transaction history instead.
  const creditsUsed = totalGenerates * 1 + totalEdits * 0.5;

  return NextResponse.json({
    plan: user.plan,
    credits: user.credits,
    maxCredits,
    creditsUsed: Math.max(0, creditsUsed),
    creditsResetAt: user.creditsResetAt,
    canGenerate: user.plan !== "FREE" && user.credits >= 1,
    // Chart
    chartData,
    // Month totals
    totalGenerates,
    totalEdits,
    totalSpend: totalGenerates * 1 + totalEdits * 0.5,
  });
}