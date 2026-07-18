"use client";

/**
 * Route-group error boundary. Catches render/data errors thrown anywhere under
 * (routes) — dashboard, project pages — so a failed query surfaces a recovery
 * UI instead of a blank screen or a perpetual skeleton. `reset()` re-renders the
 * segment (re-runs the failed fetch) without a full reload.
 */

import { useEffect } from "react";
import { AlertCircle } from "lucide-react";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[route error]", error);
  }, [error]);

  return (
    <div className="h-screen w-full flex flex-col items-center justify-center bg-[#020202] text-[#FAFAFA] font-sans antialiased p-6">
      <div className="bg-[#000000] border border-[#2A2A2A] rounded-2xl p-8 max-w-sm w-full text-center space-y-4">
        <div className="mx-auto size-10 bg-red-500/10 border border-red-500/20 rounded-xl grid place-items-center">
          <AlertCircle className="size-5 text-red-400" />
        </div>
        <div>
          <h3 className="text-[15px] font-medium text-[#FAFAFA] tracking-[-0.01em]">
            Something went wrong
          </h3>
          <p className="text-[13px] text-[#A8A8A8] mt-2 leading-[1.5]">
            We couldn&apos;t load this page. This is usually temporary — try again.
          </p>
        </div>
        <button
          onClick={reset}
          className="font-sans text-[13px] font-semibold px-5 py-[9px] rounded-full cursor-pointer transition-all hover:-translate-y-0.5 bg-[#FFB800] text-[#0A0A0A]"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
