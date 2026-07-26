/**
 * lib/auth.ts
 *
 * Shared server-side Clerk auth resolution for API routes. Project-scoped
 * routes resolve the local User.id before filtering.
 */

import { auth, currentUser } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { syncClerkUser } from "@/features/credits/lib/credits";

export type AuthReason = "UNAUTHENTICATED" | "NO_USER";

export interface ResolvedUser {
  userId: string | null;
  reason: AuthReason | null;
  clerkId: string | null;
}

/** Resolve the Clerk session to the local DB user's ObjectId, provisioning lazily. */
export async function getDbUserId(): Promise<ResolvedUser> {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return { userId: null, reason: "UNAUTHENTICATED", clerkId: null };
  }

  const user = await prisma.user.findUnique({
    where: { clerkId },
    select: { id: true },
  });
  if (user) return { userId: user.id, reason: null, clerkId };

  const clerkUser = await currentUser();
  const email = clerkUser?.emailAddresses[0]?.emailAddress;
  if (email) {
    const created = await syncClerkUser({
      clerkId,
      email,
      name: [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(" ") || null,
    });
    return { userId: created.id, reason: null, clerkId };
  }

  return { userId: null, reason: "NO_USER", clerkId };
}
