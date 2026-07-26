"use client";

/**
 * app/(auth)/sso-callback/page.tsx
 *
 * OAuth (Google) redirect lands here. AuthenticateWithRedirectCallback is a
 * Clerk control component — it just calls clerk.handleRedirectCallback() to
 * finish the flow and create the session, then navigates to the completion
 * URL passed on the sign-in/sign-up side (/dashboard/projects). It's part of
 * clerk-js core, so it does NOT load the @clerk/ui CDN bundle.
 */

import { AuthenticateWithRedirectCallback } from "@clerk/nextjs";

export default function SSOCallbackPage() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#020202]">
      <div className="flex flex-col items-center gap-4">
        <svg
          className="animate-spin text-[#FFB800]"
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        >
          <path d="M21 12a9 9 0 1 1-6.219-8.56" />
        </svg>
        <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#5C5C5C]">
          Completing sign in…
        </p>
      </div>
      <AuthenticateWithRedirectCallback
        signInFallbackRedirectUrl="/dashboard/projects"
        signUpFallbackRedirectUrl="/dashboard/projects"
      />
    </div>
  );
}
