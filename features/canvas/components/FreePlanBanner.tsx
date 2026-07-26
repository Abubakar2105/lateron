/**
 * components/canvas/FreePlanBanner.tsx
 *
 * Persistent upgrade prompt shown in the chat panel while the user is on the
 * FREE plan (which includes no generations). Unlike CreditErrorBanner, this
 * shows proactively — before the user attempts a generation.
 *
 * The entire banner is clickable and routes to the dedicated upgrade page
 * (/dashboard/upgrade), where FREE users see the pricing plans first.
 */

"use client";

import React, { memo } from "react";
import { useRouter } from "next/navigation";
import { Crown, ArrowRight } from "lucide-react";

const FreePlanBanner = memo(function FreePlanBanner() {
  const router = useRouter();

  const goToUpgrade = () => router.push("/dashboard/upgrade");

  return (
    <button
      type="button"
      onClick={goToUpgrade}
      aria-label="Upgrade your plan to start generating designs"
      className="group mx-4 mt-3 w-[calc(100%-2rem)] text-left rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 flex items-start gap-3 transition-colors cursor-pointer hover:border-amber-500/40 hover:bg-amber-500/10"
    >
      <div className="shrink-0 mt-0.5 size-6 rounded bg-amber-500/10 flex items-center justify-center">
        <Crown className="size-3.5 text-amber-500" />
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-semibold text-amber-400">
          Upgrade to start generating
        </p>
        <p className="text-[11px] text-[#71717A] mt-0.5 leading-relaxed">
          The free plan doesn&apos;t include generations. Pick a plan to turn your
          prompts into designs.
        </p>
        <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold font-mono uppercase tracking-wider px-2.5 py-1 rounded transition-colors bg-amber-500/10 text-amber-400 group-hover:bg-amber-500/20 border border-amber-500/20">
          View plans
          <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </button>
  );
});

export default FreePlanBanner;
