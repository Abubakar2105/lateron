"use client";

/**
 * Landing pricing CTA button (logged-out).
 *
 * A visitor who picks a plan here is sent through Clerk signup. We stash the
 * chosen plan (survives the auth flow via localStorage) so the dashboard
 * can claim it and redirect straight to Polar checkout — otherwise the plan
 * choice is lost and the user lands on an empty dashboard instead of buying.
 * See features/credits/lib/pending-plan.ts and the dashboard claim handler.
 *
 * The parent landing page is a Server Component, so this thin client wrapper
 * exists only to attach the onClick that stashes the plan before SignUpButton
 * opens Clerk (mirrors landing-prompt-box.tsx).
 */

import { SignUpButton } from "@clerk/nextjs";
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
    <SignUpButton>
      <button
        data-umami-event={umamiEvent}
        // Persist before navigating to sign-up — must be synchronous in the click handler.
        onClick={() => setPendingPlan(plan)}
        className={`${className} group mb-8 active:translate-y-px active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB800] focus-visible:ring-offset-2 focus-visible:ring-offset-[#020202]`}
      >
        {label}
      </button>
    </SignUpButton>
  );
}
