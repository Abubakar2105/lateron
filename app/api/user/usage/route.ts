/**
 * app/api/user/usage/route.ts
 *
 * Returns:
 *  - Current credit balance + plan info
 *  - Last 30 days of credit spend bucketed by day
 *  - Totals for generates vs edits this month
 */

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { PLAN_CREDITS } from "@/features/credits/lib/credits";

export async function GET() {
  const { userId: clerkId } = await auth();
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const since = new Date();
  since.setDate(since.getDate() - 29);
  since.setHours(0, 0, 0, 0);

  const user = await prisma.user.findUnique({
    where: { clerkId },
    select: {
      id: true,
      plan: true,
      credits: true,
      creditsResetAt: true,
      transactions: {
        where: {
          createdAt: { gte: since },
          type: { in: ["GENERATE", "EDIT", "REFUND"] },
        },
        select: {
          type: true,
          amount: true,
          createdAt: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { transactions } = user;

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
  let totalSpend = 0;

  for (const tx of transactions) {
    const key = tx.createdAt.toISOString().slice(0, 10);
    if (!buckets[key]) continue;

    if (tx.type === "REFUND") {
      buckets[key].spend -= tx.amount;
      totalSpend -= tx.amount;
      continue;
    }

    const cost = Math.abs(tx.amount);
    buckets[key].spend += cost;
    totalSpend += cost;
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

  totalSpend = Math.max(0, totalSpend);

  const chartData = Object.values(buckets);

  const maxCredits = PLAN_CREDITS[user.plan];
  const creditsUsed = totalSpend;

  return NextResponse.json({
    plan: user.plan,
    credits: user.credits,
    maxCredits,
    creditsUsed,
    creditsResetAt: user.creditsResetAt,
    canGenerate: user.credits > 0,
    // Chart
    chartData,
    // Month totals
    totalGenerates,
    totalEdits,
    totalSpend,
  });
}