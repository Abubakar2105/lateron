/**
 * components/chat-panel/CreditErrorBanner.tsx
 *
 * Shown directly below ChatHeader when lastCreditError is set.
 * NO_PLAN → upgrade CTA
 * INSUFFICIENT_CREDITS → refill CTA
 */

"use client";

import React, { memo } from "react";
import { useRouter } from "next/navigation";
import { Crown, Zap, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CreditError } from "@/features/canvas/context/canvas-context";

interface Props {
  error: CreditError;
  onDismiss?: () => void;
}

const CreditErrorBanner = memo(function CreditErrorBanner({ error, onDismiss }: Props) {
  const router = useRouter();
  const isNoPlan = error.type === "NO_PLAN";

  return (
    <div
      className={cn(
        "mx-4 mt-3 rounded-lg border p-3 flex items-start gap-3",
        isNoPlan
          ? "bg-amber-500/5 border-amber-500/20"
          : "bg-red-500/5 border-red-500/20"
      )}
    >
      <div
        className={cn(
          "shrink-0 mt-0.5 size-6 rounded flex items-center justify-center",
          isNoPlan ? "bg-amber-500/10" : "bg-red-500/10"
        )}
      >
        {isNoPlan ? (
          <Crown className="size-3.5 text-amber-500" />
        ) : (
          <Zap className="size-3.5 text-red-400" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className={cn(
          "text-[11px] font-semibold",
          isNoPlan ? "text-amber-400" : "text-red-400"
        )}>
          {isNoPlan ? "Upgrade to generate designs" : "Out of credits"}
        </p>
        <p className="text-[11px] text-[#71717A] mt-0.5 leading-relaxed">
          {isNoPlan
            ? "The free plan doesn't include generations. Pick a plan to get started."
            : `You have ${error.balance} credits left — not enough for this action.`}
        </p>
        <button
          type="button"
          onClick={() => router.push("/dashboard?tab=upgrade")}
          className={cn(
            "mt-2 inline-flex items-center gap-1 text-[11px] font-semibold font-mono uppercase tracking-wider px-2.5 py-1 rounded transition-colors cursor-pointer",
            isNoPlan
              ? "bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 border border-amber-500/20"
              : "bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20"
          )}
        >
          {isNoPlan ? "View plans" : "Get more credits"}
          <Crown className="size-3" />
        </button>
      </div>

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 p-0.5 rounded text-[#52525B] hover:text-[#71717A] transition-colors cursor-pointer"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
});

export default CreditErrorBanner;