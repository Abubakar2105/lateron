import { Loader2 } from "lucide-react";

// Shown during navigation into a project, before the client canvas mounts.
// Mirrors the in-page pending state so the transition doesn't flash blank.
export default function ProjectLoading() {
  return (
    <div className="h-screen w-full flex flex-col items-center justify-center bg-[#020202] text-[#FAFAFA] font-sans antialiased">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="size-5 text-[#FFB800] animate-spin" />
        <p className="text-[12px] text-[#5C5C5C] mt-1 font-mono uppercase tracking-[0.1em]">
          Loading canvas environment...
        </p>
      </div>
    </div>
  );
}
