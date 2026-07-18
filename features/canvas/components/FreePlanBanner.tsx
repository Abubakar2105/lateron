/**
 * components/canvas/FreePlanBanner.tsx
 *
 * Persistent upgrade prompt shown in the chat panel while the user is on the
 * FREE plan (which includes no generations). Unlike CreditErrorBanner, this
 * shows proactively — before the user attempts a generation.
 */

"use client";

import React, { memo } from "react";
import { useRouter } from "next/navigation";
import { Crown } from "lucide-react";

const FreePlanBanner = memo(function FreePlanBanner() {
  const router = useRouter();

  return (
    <div className="mx-4 mt-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 flex items-start gap-3">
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
        <button
          type="button"
          onClick={() => router.push("/dashboard?tab=upgrade")}
          className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold font-mono uppercase tracking-wider px-2.5 py-1 rounded transition-colors cursor-pointer bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 border border-amber-500/20"
        >
          View plans
          <Crown className="size-3" />
        </button>
      </div>
    </div>
  );
});

export default FreePlanBanner;
