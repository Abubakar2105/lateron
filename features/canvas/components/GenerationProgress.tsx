"use client";

import React, { useState, useEffect, memo } from "react";

const BUILD_PHRASES = [
  "Analyzing your prompt…",
  "Sketching the layout…",
  "Applying visual style…",
  "Rendering UI architecture…",
  "Almost done…",
];

interface Props {
  progressPct: number;
  // phraseIndex is gone — this component owns it
}

// memo: only re-renders when progressPct changes
const GenerationProgress = memo(function GenerationProgress({ progressPct }: Props) {
  const [phraseIndex, setPhraseIndex] = useState(0);

  // Reset and cycle phrases while visible
  useEffect(() => {
    setPhraseIndex(0);
    const interval = setInterval(
      () => setPhraseIndex((i) => (i + 1) % BUILD_PHRASES.length),
      2400
    );
    return () => clearInterval(interval);
  }, []); // Mounts when isGenerating turns true, unmounts when false — perfect lifecycle

  return (
    <div className="mx-1 rounded-lg border border-[#27272A] bg-[#18181B] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-[#E4E4E7] font-medium">
          {BUILD_PHRASES[phraseIndex]}
        </span>
        <span className="text-[11px] text-[#71717A] font-mono font-medium tabular-nums">
          {progressPct}%
        </span>
      </div>
      <div className="h-1.5 bg-[#27272A] rounded-sm overflow-hidden">
        <div
          className="h-full bg-amber-500 transition-all duration-500 ease-out"
          style={{ width: `${Math.max(progressPct, 4)}%` }}
        />
      </div>
    </div>
  );
});

export default GenerationProgress;