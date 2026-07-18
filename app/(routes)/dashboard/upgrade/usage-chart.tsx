"use client";

/**
 * app/(routes)/dashboard/upgrade/usage-chart.tsx
 *
 * The recharts-backed usage area chart, split out of the upgrade page so
 * recharts (a large dependency) is code-split into its own chunk and loaded via
 * next/dynamic({ ssr:false }) only when the billing page actually mounts —
 * instead of shipping in the page's initial JS. This is the App H3 fix.
 */

import React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { Zap, RefreshCw } from "lucide-react";

export interface ChartDay {
  date: string;
  spend: number;
  generates: number;
  edits: number;
}

type ChartDatum = ChartDay & { displayDate: string };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload as ChartDay;
  return (
    <div className="bg-[#0A0A0A] border border-[#2A2A2A] rounded-xl px-3.5 py-3 text-xs shadow-xl">
      <p className="text-[#5C5C5C] mb-2.5 font-mono text-[10px] uppercase tracking-wider">{label}</p>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-8">
          <span className="text-[#A8A8A8] flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#FFB800] inline-block" />
            Credits spent
          </span>
          <span className="text-[#FAFAFA] font-semibold font-mono">{d.spend.toFixed(1)}</span>
        </div>
        <div className="flex items-center justify-between gap-8">
          <span className="text-[#A8A8A8] flex items-center gap-2">
            <Zap className="size-3 text-[#FFB800]" />
            Generates
          </span>
          <span className="text-[#FAFAFA] font-mono">{d.generates}</span>
        </div>
        <div className="flex items-center justify-between gap-8">
          <span className="text-[#A8A8A8] flex items-center gap-2">
            <RefreshCw className="size-3 text-[#5C5C5C]" />
            Edits
          </span>
          <span className="text-[#FAFAFA] font-mono">{d.edits}</span>
        </div>
      </div>
    </div>
  );
}

export default function UsageChart({ data }: { data: ChartDatum[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
        <defs>
          <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#FFB800" stopOpacity={0.25} />
            <stop offset="95%" stopColor="#FFB800" stopOpacity={0} />
          </linearGradient>
        </defs>

        <CartesianGrid vertical={false} stroke="#2A2A2A" strokeDasharray="3 3" />

        <XAxis
          dataKey="displayDate"
          tick={{ fill: "#5C5C5C", fontSize: 10, fontFamily: "monospace" }}
          axisLine={false}
          tickLine={false}
          interval={0}
        />

        <YAxis
          tick={{ fill: "#5C5C5C", fontSize: 10, fontFamily: "monospace" }}
          axisLine={false}
          tickLine={false}
          allowDecimals={false}
          tickFormatter={(v) => (v === 0 ? "" : v)}
        />

        <Tooltip
          content={<ChartTooltip />}
          cursor={{ stroke: "#3A3A3A", strokeWidth: 1, strokeDasharray: "4 2" }}
        />

        <Area
          type="monotone"
          dataKey="spend"
          stroke="#FFB800"
          strokeWidth={1.5}
          fill="url(#spendGradient)"
          dot={false}
          activeDot={{ r: 3, fill: "#FFB800", stroke: "#020202", strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
