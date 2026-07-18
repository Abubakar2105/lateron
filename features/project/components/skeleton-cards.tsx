import React, { memo } from "react";

export const SkeletonCard = memo(function SkeletonCard() {
  return (
    <div className="bg-[#18181B] border border-[#27272A] rounded-lg overflow-hidden animate-pulse min-h-[233px] flex flex-col justify-between">
      <div>
        <div className="h-40 bg-[#09090B]/40" />
        <div className="p-4 space-y-2">
          <div className="h-3 w-2/3 bg-[#27272A] rounded" />
          <div className="h-2.5 w-1/3 bg-[#27272A]/60 rounded" />
        </div>
      </div>
      <div className="p-3 bg-[#202024]/20 border-t border-[#27272A] h-10" />
    </div>
  );
});

export function SkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6 pt-2">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}