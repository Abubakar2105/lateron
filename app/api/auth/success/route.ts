/**
 * app/api/auth/success/route.ts
 *
 * Kinde's post-login landing route (KINDE_POST_LOGIN_REDIRECT_URL).
 * Runs once per login on the server, right after Kinde completes the callback:
 * ensures the local User row exists (first sign-up creates it), then redirects
 * to the dashboard.
 *
 * This is the primary place user rows are created. getDbUserId() still upserts
 * lazily as a safety net for any authenticated request that somehow skips this
 * route (e.g. a direct API hit before the redirect completes).
 */

import { NextRequest, NextResponse } from "next/server";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { syncKindeUser } from "@/features/credits/lib/credits";

export async function GET(req: NextRequest) {
  const { getUser, isAuthenticated } = getKindeServerSession();

  // Absolute base for redirects — KINDE_SITE_URL in prod, request origin as
  // fallback so this works across environments without extra config.
  const base = process.env.KINDE_SITE_URL ?? new URL(req.url).origin;

  // No valid session yet: bounce to login rather than erroring.
  if (!(await isAuthenticated())) {
    return NextResponse.redirect(new URL("/api/auth/login", base));
  }

  const kindeUser = await getUser();
  if (kindeUser?.id && kindeUser.email) {
    // Idempotent upsert — creates the row on first login, refreshes name/email
    // on subsequent ones. Never resets credits (see syncKindeUser).
    await syncKindeUser({
      kindeId: kindeUser.id,
      email: kindeUser.email,
      name: [kindeUser.given_name, kindeUser.family_name]
        .filter(Boolean)
        .join(" ") || null,
    });
  }

  return NextResponse.redirect(new URL("/dashboard", base));
}
