"use client";

import { useEffect } from "react";
import { AlertCircle } from "lucide-react";

// Error boundary for the canvas/project route. The generation and canvas code
// is the most failure-prone surface, so a thrown render error lands here with a
// recovery path instead of a blank screen.
export default function ProjectError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[project] render error:", error);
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
            The canvas failed to load. Your saved designs are safe — try again.
          </p>
        </div>
        <button
          onClick={reset}
          className="w-full font-sans text-[13px] font-semibold px-5 py-2.5 rounded-full bg-[#FFB800] text-[#0A0A0A] cursor-pointer transition-all hover:-translate-y-0.5"
        >
          Retry
        </button>
      </div>
    </div>
  );
}
