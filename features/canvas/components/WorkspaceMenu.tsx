/**
 * components/chat-panel/WorkspaceMenu.tsx
 *
 * Changes:
 *  - Pulls live credit data from useCredits() instead of hardcoded values.
 *  - Shows plan badge next to project name.
 *  - Credit bar and count reflect real balance.
 *  - mousedown listener only attached while open (perf fix from previous pass).
 */

"use client";

import React, { useState, useRef, useEffect, memo } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { ChevronDown, CreditCard, Crown, Settings, LayoutDashboard, Zap } from "lucide-react";
import { useCredits } from "@/features/credits/api/use-credits";

const PLAN_LABEL: Record<string, string> = {
  FREE: "Free",
  PRO: "Pro",
  ULTIMATE: "Ultimate",
};

const PLAN_COLOR: Record<string, string> = {
  FREE: "text-[#5C5C5C]",
  PRO: "text-[#FFB800]",
  ULTIMATE: "text-purple-400",
};

interface WorkspaceMenuProps {
  projectName?: string | null;
}

const WorkspaceMenu = memo(function WorkspaceMenu({ projectName }: WorkspaceMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const { credits, maxCredits, plan, creditPct, canGenerate, creditsResetAt } = useCredits();

  // creditPct is the percentage of credits REMAINING, so warnings fire as it drops.
  const isHighUsage = creditPct < 30;
  const isCritical = creditPct < 10 || (plan !== "FREE" && credits < 5);

  const handleNavigate = (path: string) => {
    router.push(path);
    setOpen(false);
  };

  // Only mount the global mousedown listener when the dropdown is open
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const currentName = projectName ?? "Untitled Project";

  // Format reset date
  const resetLabel = creditsResetAt
    ? new Date(creditsResetAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })
    : null;

  return (
    <div ref={ref} className="relative flex-1 min-w-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex items-center gap-3 w-full px-2.5 py-2 -mx-2.5 rounded-lg transition-all cursor-pointer border border-transparent",
          "hover:bg-[rgba(255,255,255,0.03)]",
          open && "bg-[#000000] border-[#2A2A2A]"
        )}
      >
        <div className="flex-1 min-w-0 text-left">
          <div className="flex items-center gap-2">
            <p className="text-[13px] font-semibold text-[#FAFAFA] leading-tight truncate">
              {currentName}
            </p>
            {/* Plan badge */}
            <span className={cn(
              "shrink-0 text-[9px] font-mono font-bold uppercase tracking-[0.1em] px-1.5 py-0.5 rounded-md border",
              plan === "FREE"
                ? "text-[#5C5C5C] border-[#2A2A2A] bg-transparent"
                : plan === "PRO"
                ? "text-[#FFB800] border-[rgba(255,184,0,0.2)] bg-[rgba(255,184,0,0.08)]"
                : "text-purple-400 border-purple-400/20 bg-purple-400/10"
            )}>
              {PLAN_LABEL[plan]}
            </span>
          </div>
          <p className="text-[10px] text-[#5C5C5C] mt-0.5 truncate">
            Dashboard &amp; settings
          </p>
        </div>
        <ChevronDown
          className={cn(
            "size-3.5 text-[#5C5C5C] shrink-0 transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-2 w-72 max-w-[calc(100vw-2rem)] py-2 rounded-xl border border-[#2A2A2A] bg-[#000000] z-50 shadow-2xl">

          {/* Navigation */}
          <div className="px-4 py-1.5">
            <p className="text-[10px] font-mono font-semibold uppercase tracking-[0.12em] text-[#5C5C5C]">
              // workspace
            </p>
          </div>
          <div className="px-2">
            <button
              type="button"
              onClick={() => handleNavigate("/dashboard")}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-[#A8A8A8] hover:text-[#FAFAFA] hover:bg-[rgba(255,255,255,0.03)] transition-colors cursor-pointer rounded-lg"
            >
              <LayoutDashboard className="size-3.5 text-[#5C5C5C]" />
              <span className="flex-1 text-left font-medium">Go to Dashboard</span>
            </button>
          </div>

          <div className="my-2 border-t border-[#2A2A2A]" />

          {/* Account */}
          <div className="px-4 py-1.5">
            <p className="text-[10px] font-mono font-semibold uppercase tracking-[0.12em] text-[#5C5C5C]">
              // account
            </p>
          </div>

          {/* Credit meter */}
          <div className="px-4 py-3">
            {plan === "FREE" ? (
              /* Free plan — just show upgrade prompt, no meter */
              <div className="flex items-center gap-3">
                <Zap className="size-3.5 text-[#5C5C5C] shrink-0" />
                <div className="flex-1">
                  <p className="text-[13px] text-[#FAFAFA] font-medium">No active plan</p>
                  <p className="text-[11px] text-[#5C5C5C] mt-0.5">
                    Upgrade to start generating designs
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3">
                <CreditCard
                  className={cn(
                    "size-3.5 shrink-0 mt-0.5",
                    isCritical ? "text-red-400" : isHighUsage ? "text-[#FFB800]" : "text-[#5C5C5C]"
                  )}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[13px] text-[#FAFAFA] font-medium">Credits</span>
                    <span className={cn(
                      "text-[10px] font-mono px-2 py-0.5 rounded-md font-semibold",
                      isCritical
                        ? "text-red-400 bg-red-500/10 border border-red-500/20"
                        : isHighUsage
                        ? "text-[#FFB800] bg-[rgba(255,184,0,0.08)] border border-[rgba(255,184,0,0.2)]"
                        : "text-[#5C5C5C] bg-[#020202] border border-[#2A2A2A]"
                    )}>
                      {credits % 1 === 0 ? credits : credits.toFixed(1)}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full h-1.5 bg-[#020202] rounded-full overflow-hidden border border-[#2A2A2A]/50">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-500",
                        isCritical ? "bg-red-500" : isHighUsage ? "bg-[#FFB800]/80" : "bg-[#FFB800]"
                      )}
                      style={{ width: `${Math.min(creditPct, 100)}%` }}
                    />
                  </div>

                  {/* Reset date */}
                  {resetLabel && (
                    <p className="text-[10px] text-[#5C5C5C] mt-2 font-mono">
                      Resets {resetLabel}
                    </p>
                  )}

                  {/* Low credit warning */}
                  {isCritical && (
                    <p className="text-[10px] text-red-400 mt-1.5 font-mono">
                      Running low — upgrade for more credits
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="px-2 space-y-0.5 pb-1">
            <button
              type="button"
              onClick={() => handleNavigate("/dashboard?tab=upgrade")}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-[#FFB800] hover:text-[#FFB800]/90 hover:bg-[rgba(255,184,0,0.05)] transition-colors cursor-pointer rounded-lg font-medium"
            >
              <Crown className="size-3.5" />
              <span className="flex-1 text-left">
                {plan === "FREE" ? "Upgrade Plan" : "Manage Plan"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleNavigate("/dashboard?tab=settings")}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-[#A8A8A8] hover:text-[#FAFAFA] hover:bg-[rgba(255,255,255,0.03)] transition-colors cursor-pointer rounded-lg"
            >
              <Settings className="size-3.5 text-[#5C5C5C]" />
              <span className="flex-1 text-left">Account Settings</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

export default WorkspaceMenu;