"use client";

import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import dynamic from "next/dynamic";
import { userKeys } from "@/features/user/api/use-user";
import {
  Check,
  ArrowUpRight,
  ShieldCheck,
  Loader2,
  TrendingDown,
  Zap,
  RefreshCw,
  CreditCard,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChartDay } from "./usage-chart";

// recharts is a large dependency and only paints below the fold on this one
// page. Load it as its own client-only chunk (ssr:false) so it stays out of the
// billing page's initial JS; a lightweight skeleton holds the layout until it
// hydrates. (App H3)
const UsageChart = dynamic(() => import("./usage-chart"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full animate-pulse rounded-lg bg-[#141414]" />
  ),
});

// ─── Types ────────────────────────────────────────────────────────────────────

interface UsageData {
  plan: "FREE" | "PRO" | "ULTIMATE";
  credits: number;
  maxCredits: number;
  creditsUsed: number;
  creditsResetAt: string | null;
  canGenerate: boolean;
  chartData: ChartDay[];
  totalGenerates: number;
  totalEdits: number;
  totalSpend: number;
}

// ─── Plans config ─────────────────────────────────────────────────────────────

const PLANS = [
  {
    id: "PRO" as const,
    name: "Pro",
    tagline: "Standard generation volume for personal use.",
    price: 9,
    credits: 50,
    features: [
      "50 generation credits per month",
      "Commercial usage rights",
      "Standard 4K upscaling",
      "Priority Rendering",
    ],
  },
  {
    id: "ULTIMATE" as const,
    name: "Ultimate",
    tagline: "High-volume generation for power users.",
    price: 30,
    credits: 200,
    features: [
      "200 generation credits per month",
      "Commercial usage rights",
      "Standard 4K upscaling",
      "Priority Rendering",
    ],
  },
];

const PLAN_LABEL: Record<string, string> = { FREE: "Free", PRO: "Pro", ULTIMATE: "Ultimate" };

// ─── Custom tooltip ───────────────────────────────────────────────────────────

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn("bg-[#2A2A2A] rounded-lg animate-pulse", className)} />
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function BillingPage() {
  const { data, isLoading, isError } = useQuery<UsageData>({
    queryKey: userKeys.usage(),
    queryFn: () => axios.get("/api/user/usage").then((r) => r.data),
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });

  const usedPct = data
    ? Math.min(100, (data.creditsUsed / Math.max(data.maxCredits, 1)) * 100)
    : 0;

  const isCritical = usedPct > 90;
  const isHighUsage = usedPct > 70;

  // Only show the last 14 days on mobile-ish widths, all 30 on wide
  const visibleChartData = useMemo(() => {
    if (!data?.chartData) return [];
    // Show every other label to avoid crowding
    return data.chartData.map((d, i) => ({
      ...d,
      // Blank out labels on non-milestone days to reduce clutter
      displayDate: i % 5 === 0 || i === data.chartData.length - 1 ? d.date : "",
    }));
  }, [data?.chartData]);

  const resetLabel = data?.creditsResetAt
    ? new Date(data.creditsResetAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })
    : null;

  // FREE users have 0 credits and no generation history, so the balance card
  // and 30-day usage chart are empty/meaningless for them. We surface pricing
  // first instead; paid users keep the usage-first layout. Plan is unknown
  // while loading, so we hold the neutral (usage-first) skeleton until data
  // arrives to avoid flashing the wrong layout.
  const isFree = data?.plan === "FREE";

  // ── Header (copy adapts to plan once known) ──
  const headerBlock = (
    <div>
      <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#5C5C5C] mb-2.5">
        [ <span className="text-[#FFB800]">01</span> / DASHBOARD.BILLING ]
      </div>
      <h1 className="font-sans font-medium text-[clamp(24px,3vw,36px)] leading-none tracking-[-0.03em] text-[#FAFAFA]">
        {!isLoading && isFree ? "Choose your plan" : "Usage & Pricing Tiers"}
      </h1>
      <p className="text-[13px] text-[#A8A8A8] leading-[1.5] mt-2">
        {!isLoading && isFree
          ? "Subscribe to unlock generation credits and start creating high-fidelity mockups."
          : "Monitor your monthly generation metrics and subscription configuration."}
      </p>
    </div>
  );

  // ── Free-plan context banner (shown above the plans for FREE users) ──
  const freeBanner = (
    <div className="bg-[rgba(255,184,0,0.05)] border border-[rgba(255,184,0,0.2)] rounded-2xl p-5 flex items-start gap-3">
      <Zap className="size-4 text-[#FFB800] mt-0.5 shrink-0" />
      <div>
        <p className="text-[13px] font-medium text-[#FAFAFA]">You&apos;re on the Free plan</p>
        <p className="text-[12px] text-[#A8A8A8] mt-1 leading-[1.5]">
          The Free plan doesn&apos;t include generation credits. Pick a plan below to start creating —
          your balance and usage insights appear here once you subscribe.
        </p>
      </div>
    </div>
  );

  // ── Credit Balance ──
  const balanceCard = (
    <div className="bg-[#000000] border border-[#2A2A2A] rounded-2xl p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center transition-all hover:border-[#3A3A3A]">
      <div className="md:col-span-4 space-y-1.5">
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C5C5C] block">
          // remaining credits
        </span>
        {isLoading ? (
          <Skeleton className="h-10 w-24" />
        ) : (
          <div className="flex items-baseline gap-2">
            <span className={cn(
              "text-4xl font-semibold tabular-nums tracking-tight",
              isCritical ? "text-red-400" : "text-[#FAFAFA]"
            )}>
              {data?.credits ?? 0}
            </span>
            <span className="text-sm text-[#A8A8A8]">
              left
            </span>
          </div>
        )}
      </div>

      <div className="md:col-span-8 space-y-2.5">
        <div className="flex justify-between items-center text-xs">
          <span className="text-[#A8A8A8]">Usage Tracking</span>
          {isLoading ? (
            <Skeleton className="h-4 w-20" />
          ) : (
            <span className="text-[#FAFAFA] font-mono text-[13px] font-medium">
              {data?.creditsUsed ?? 0} used
            </span>
          )}
        </div>

        <div className="h-2 bg-[#2A2A2A] rounded-full overflow-hidden">
          <div
            className={cn(
              "h-full transition-all duration-500 rounded-full",
              isCritical ? "bg-red-500" : isHighUsage ? "bg-[#FFB800]/80" : "bg-[#FFB800]"
            )}
            style={{ width: `${usedPct}%` }}
          />
        </div>

        <div className="flex justify-between items-center text-[11px] text-[#5C5C5C]">
          <span className="font-mono">{resetLabel ? `Resets ${resetLabel}` : "Resets monthly"}</span>
          {isLoading ? (
            <Skeleton className="h-4 w-16" />
          ) : (
            <span className={cn(
              "font-medium font-mono uppercase px-2 py-0.5 rounded-md text-[10px] border tracking-wider",
              data?.plan === "FREE"
                ? "text-[#5C5C5C] border-[#2A2A2A] bg-transparent"
                : "text-[#FFB800] bg-[rgba(255,184,0,0.08)] border-[rgba(255,184,0,0.2)]"
            )}>
              {PLAN_LABEL[data?.plan ?? "FREE"]} Plan
            </span>
          )}
        </div>
      </div>
    </div>
  );

  // ── Usage Chart ──
  const usageChartBlock = (
    <div className="bg-[#000000] border border-[#2A2A2A] rounded-2xl p-6 space-y-5 transition-all hover:border-[#3A3A3A]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-medium text-[#FAFAFA]">Credit Spend — Last 30 Days</h2>
          <p className="text-[11px] text-[#5C5C5C] mt-1 font-mono">
            Each generation costs 1 credit · Each edit costs 0.5 credits
          </p>
        </div>

        {/* Month stat chips */}
        {!isLoading && data && (
          <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
            <div className="flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-1 rounded-lg border border-[#2A2A2A] bg-[#020202] text-[#A8A8A8]">
              <Zap className="size-3 text-[#FFB800]" />
              {data.totalGenerates} gen
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-1 rounded-lg border border-[#2A2A2A] bg-[#020202] text-[#A8A8A8]">
              <RefreshCw className="size-3 text-[#5C5C5C]" />
              {data.totalEdits} edits
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-1 rounded-lg border border-[rgba(255,184,0,0.2)] bg-[rgba(255,184,0,0.05)] text-[#FFB800]">
              <TrendingDown className="size-3" />
              {data.totalSpend.toFixed(1)} credits
            </div>
          </div>
        )}
      </div>

      {/* Chart area */}
      {isLoading ? (
        <div className="h-[180px] flex items-center justify-center">
          <Loader2 className="size-4 text-[#FFB800] animate-spin" />
        </div>
      ) : isError ? (
        <div className="h-[180px] flex items-center justify-center text-xs text-[#5C5C5C]">
          Failed to load usage data.
        </div>
      ) : (
        <div className="h-[180px] w-full">
          <UsageChart data={visibleChartData} />
        </div>
      )}

      {/* Zero state */}
      {!isLoading && !isError && data?.totalSpend === 0 && (
        <p className="text-center text-[11px] text-[#5C5C5C] -mt-2 font-mono">
          No credit activity in the last 30 days
        </p>
      )}
    </div>
  );

  // ── Plan Grid ──
  const planGrid = (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px] pt-2">
      {PLANS.map((plan) => {
        const isCurrent = data?.plan === plan.id;

        return (
          <div
            key={plan.id}
            className={cn(
              "bg-[#000000] border rounded-2xl flex flex-col justify-between relative overflow-hidden transition-all hover:-translate-y-0.5",
              isCurrent ? "border-[#FFB800]" : "border-[#2A2A2A] hover:border-[#3A3A3A]"
            )}
          >
            {isCurrent && (
              <div className="absolute -top-0 left-0 right-0 text-[9px] uppercase font-bold tracking-wider text-[#0A0A0A] bg-[#FFB800] px-4 py-1 text-center">
                Active
              </div>
            )}

            <div className="p-8 space-y-6">
              <div>
                <h3 className="text-xl font-medium text-[#FAFAFA] tracking-[-0.02em]">{plan.name}</h3>
                <p className="text-[13px] text-[#A8A8A8] mt-2 leading-[1.5]">{plan.tagline}</p>
              </div>

              <div className="flex items-baseline border-b border-[#2A2A2A] pb-5">
                <span className="text-4xl font-semibold text-[#FAFAFA] tracking-[-0.03em]">${plan.price}</span>
                <span className="text-sm text-[#5C5C5C] ml-2 font-mono">/ month</span>
              </div>

              <div className="flex justify-between items-center text-[13px] border-b border-[#2A2A2A] pb-4 text-[#A8A8A8]">
                <span>Monthly Volume:</span>
                <strong className="text-[#FAFAFA] font-mono font-medium">
                  {plan.credits} credits
                </strong>
              </div>

              <ul className="space-y-3 pt-2">
                {plan.features.map((feature, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-[13px] text-[#A8A8A8]">
                    <Check className="size-4 text-[#FFB800] shrink-0 mt-0.5" />
                    <span className="leading-relaxed text-[#FAFAFA]">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-6 bg-[rgba(2,2,2,0.5)] border-t border-[#2A2A2A] mt-auto">
              {isLoading ? (
                <Skeleton className="h-11 w-full rounded-full" />
              ) : isCurrent ? (
                <div className="flex flex-col gap-2">
                  <div className="w-full py-3 text-center text-[13px] text-[#5C5C5C] bg-[#000000] border border-[#2A2A2A] rounded-full font-medium flex items-center justify-center gap-2 cursor-default">
                    <ShieldCheck className="size-4 text-[#FFB800]" />
                    Current Subscription
                  </div>
                  {/* Every plan card here is a paid plan, so the current
                      one always has a Polar subscription to manage. */}
                  <button
                    onClick={() => {
                      // Portal resolves the customer id from the session.
                      window.location.href = "/api/portal";
                    }}
                    className="w-full py-2.5 rounded-full text-[13px] font-medium text-[#A0A0A0] bg-transparent border border-[#2A2A2A] hover:border-[#3A3A3A] hover:text-white transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CreditCard className="size-4" />
                    Manage subscription
                  </button>
                </div>
              ) : (
                <button
                  data-umami-event="checkout-click"
                  onClick={() => {

                    window.location.href = `/api/checkout?plan=${plan.id}`;
                  }}
                  className="w-full py-3 rounded-full text-[13px] font-semibold bg-[#FFB800] text-[#0A0A0A] hover:bg-[#FFB800]/90 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_4px_16px_-4px_rgba(255,184,0,0.35)] hover:shadow-[0_6px_20px_-4px_rgba(255,184,0,0.5)]"
                >
                  {data?.plan === "FREE" ? "Upgrade to" : "Switch to"} {plan.name}
                  <ArrowUpRight className="size-4" />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#020202] text-[#FAFAFA] font-sans antialiased p-6 sm:p-12">
      <div className="max-w-4xl mx-auto space-y-8">
        {headerBlock}

        {isLoading ? (
          // Plan unknown during load — hold the neutral usage-first skeleton.
          <>
            {balanceCard}
            {usageChartBlock}
            {planGrid}
          </>
        ) : isFree ? (
          // FREE: pricing first (usage would be all-zero / meaningless).
          <>
            {freeBanner}
            {planGrid}
          </>
        ) : (
          // Paid: usage insights first, then manage/switch plans.
          <>
            {balanceCard}
            {usageChartBlock}
            {planGrid}
          </>
        )}
      </div>
    </div>
  );
}