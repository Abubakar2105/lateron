/**
 * app/api/health/route.ts
 *
 * Liveness/readiness probe for load balancers and uptime monitors. Pings the
 * database with a trivial command so a healthy 200 means the app can actually
 * reach Mongo, not just that the process is up. Unauthenticated by design —
 * it exposes no data, only up/down + latency.
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";
// Never cache a health check — each hit must reflect current state.
export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  try {
    // Cheapest round-trip that proves the connection is live. `$runCommandRaw`
    // with ping avoids reading any collection.
    await prisma.$runCommandRaw({ ping: 1 });
    return NextResponse.json(
      { status: "ok", db: "up", latencyMs: Date.now() - startedAt },
      { status: 200 }
    );
  } catch (err) {
    console.error("[health] database ping failed:", err);
    return NextResponse.json(
      { status: "degraded", db: "down" },
      { status: 503 }
    );
  }
}
