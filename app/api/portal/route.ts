/**
 * app/api/portal/route.ts
 *
 * Opens the Polar customer portal so a subscriber can view invoices and manage
 * or cancel their subscription.
 *
 * Security: the Polar customer id is resolved from the authenticated Clerk
 * session's local user row — never from a client-supplied value — so one user
 * can't open another user's billing portal.
 *
 * Required env:
 *   POLAR_ACCESS_TOKEN   Polar organization access token
 *   POLAR_SERVER         "sandbox" | "production" (defaults to sandbox)
 */

import { NextRequest, NextResponse } from "next/server";
import { CustomerPortal } from "@polar-sh/nextjs";
import { auth } from "@clerk/nextjs/server";
import { getDbUserId } from "@/lib/auth";
import prisma from "@/lib/prisma";

const portalHandler = CustomerPortal({
  accessToken: process.env.POLAR_ACCESS_TOKEN!,
  server: (process.env.POLAR_SERVER as "sandbox" | "production") ?? "sandbox",
  getCustomerId: async (req: NextRequest) => {
    // Header set by the wrapper below after session verification. The Polar
    // adapter only calls this after our GET has authenticated the request.
    return req.headers.get("x-polar-customer-id") ?? "";
  },
});

export async function GET(req: NextRequest) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { userId } = await getDbUserId();
  if (!userId) {
    return NextResponse.json({ error: "Invalid session" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { polarCustomerId: true },
  });

  if (!user?.polarCustomerId) {
    return NextResponse.json(
      { error: "No billing account found. Subscribe first." },
      { status: 404 }
    );
  }

  // Forward to the adapter with the trusted customer id pinned in a header.
  const headers = new Headers(req.headers);
  headers.set("x-polar-customer-id", user.polarCustomerId);
  return portalHandler(new NextRequest(req.url, { headers }));
}
