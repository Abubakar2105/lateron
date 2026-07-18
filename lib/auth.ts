/**
 * lib/auth.ts
 *
 * Shared server-side auth resolution for API routes.
 *
 * Since `Project.userId` (and every other relation) now references the local
 * `User.id` ObjectId — not the Kinde id — project-scoped routes must resolve the
 * DB user before filtering. This helper does that in one indexed lookup on the
 * unique `kindeId`, and centralizes the auth preamble that was duplicated across
 * every route.
 */

import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import prisma from "@/lib/prisma";
import { syncKindeUser } from "@/features/credits/lib/credits";

export type AuthReason = "UNAUTHENTICATED" | "NO_USER";

export interface ResolvedUser {
  /** The local DB user's ObjectId, or null when it can't be resolved. */
  userId: string | null;
  /** Why userId is null: no session (→ 401) vs. session but no row (→ 403). */
  reason: AuthReason | null;
  /** The Kinde id when a session exists (useful for logging). */
  kindeId: string | null;
}

/**
 * Resolve the authenticated session to the local DB user's ObjectId.
 *
 * Distinguishes "no session" (UNAUTHENTICATED → 401) from "session but no local
 * row yet" (NO_USER → 403, sync-first) so callers keep the right status codes.
 * One indexed lookup on the unique `kindeId`.
 */
export async function getDbUserId(): Promise<ResolvedUser> {
  const { getUser } = getKindeServerSession();
  const kindeUser = await getUser();
  if (!kindeUser?.id) {
    return { userId: null, reason: "UNAUTHENTICATED", kindeId: null };
  }

  const user = await prisma.user.findUnique({
    where: { kindeId: kindeUser.id },
    select: { id: true },
  });
  if (user) {
    return { userId: user.id, reason: null, kindeId: kindeUser.id };
  }

  // Session is valid but the local row doesn't exist yet. The row is normally
  // created at login by /api/auth/success; self-heal by upserting here
  // (idempotent) in case a request beats that route, instead of returning
  // NO_USER, which would surface a spurious 403 on a brand-new account.
  if (kindeUser.email) {
    const created = await syncKindeUser({
      kindeId: kindeUser.id,
      email: kindeUser.email,
      name: [kindeUser.given_name, kindeUser.family_name]
        .filter(Boolean)
        .join(" ") || null,
    });
    return { userId: created.id, reason: null, kindeId: kindeUser.id };
  }

  // No email on the session — can't create a valid row. Fall back to NO_USER.
  return { userId: null, reason: "NO_USER", kindeId: kindeUser.id };
}
