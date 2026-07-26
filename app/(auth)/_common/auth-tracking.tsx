"use client";

/**
 * app/(auth)/_common/auth-tracking.tsx
 *
 * Umami tracking for the dedicated auth pages. Clerk renders the form (inputs,
 * submit button) inside its own shadow-free React tree, so we can't drop a
 * `data-umami-event` on its button directly. Instead this wrapper:
 *   1. Fires a one-shot page-view event on mount (`auth-page-view`).
 *   2. Delegates clicks: when the visitor clicks Clerk's primary submit button
 *      or a social/OAuth button, fire the matching event.
 *
 * All calls go through the SSR-safe trackEvent helper, which no-ops if Umami
 * hasn't loaded — analytics never breaks the auth flow.
 */

import { useEffect, useRef } from "react";
import { trackEvent } from "@/lib/umami";

export default function AuthTracking({
  page,
  children,
}: {
  // "sign-in" | "sign-up" — distinguishes which page the events belong to.
  page: "sign-in" | "sign-up";
  children: React.ReactNode;
}) {
  const firedView = useRef(false);

  useEffect(() => {
    if (firedView.current) return;
    firedView.current = true;
    trackEvent("auth-page-view", { page });
  }, [page]);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;

    // Clerk's OAuth/social buttons carry a stable data attribute.
    const social = target.closest<HTMLElement>("[data-clerk-social-provider]");
    if (social) {
      const provider =
        social.getAttribute("data-clerk-social-provider") ?? "unknown";
      trackEvent("auth-social-click", { page, provider });
      return;
    }

    // The main submit button ("Continue" / "Sign in" / "Sign up").
    if (target.closest('button[type="submit"], button[data-localization-key]')) {
      trackEvent("auth-submit-click", { page });
    }
  };

  return <div onClickCapture={handleClick}>{children}</div>;
}
