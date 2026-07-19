"use client";

/**
 * Landing pricing CTA button (logged-out).
 *
 * A visitor who picks a plan here is sent through Kinde signup. We stash the
 * chosen plan (survives the login round-trip via localStorage) so the dashboard
 * can claim it and redirect straight to Polar checkout — otherwise the plan
 * choice is lost and the user lands on an empty dashboard instead of buying.
 * See features/credits/lib/pending-plan.ts and the dashboard claim handler.
 *
 * The parent landing page is a Server Component, so this thin client wrapper
 * exists only to attach the onClick that stashes the plan before RegisterLink's
 * full-page navigation fires (mirrors landing-prompt-box.tsx).
 */

import { RegisterLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { setPendingPlan, type PendingPlan } from "@/features/credits/lib/pending-plan";

export default function PlanCta({
  plan,
  label,
  umamiEvent,
  className,
}: {
  plan: PendingPlan;
  label: string;
  umamiEvent: string;
  className: string;
}) {
  return (
    <RegisterLink className="block mb-8">
      <button
        data-umami-event={umamiEvent}
        // Persist before RegisterLink navigates out to Kinde — must be
        // synchronous in the click handler, the redirect wipes React state.
        onClick={() => setPendingPlan(plan)}
        className={className}
      >
        {label}
      </button>
    </RegisterLink>
  );
}
