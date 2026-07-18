"use client";

import React, { memo } from "react";
import { useRouter } from "next/navigation";
import { FolderPlus, MessageSquareOff } from "lucide-react";

interface Props {
  limit: number;
}

const PromptLimitBanner = memo(function PromptLimitBanner({ limit }: Props) {
  const router = useRouter();

  return (
    <div className="mx-4 mt-3 mb-1 rounded-lg border border-[#27272A] bg-[#18181B] p-4 flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <div className="shrink-0 size-7 rounded bg-[#27272A] flex items-center justify-center mt-0.5">
          <MessageSquareOff className="size-3.5 text-[#71717A]" />
        </div>
        <div>
          <p className="text-[12px] font-semibold text-[#FAFAFA]">
            Project prompt limit reached
          </p>
          <p className="text-[11px] text-[#71717A] mt-1 leading-relaxed">
            This project has used all {limit} prompts. To keep designing, start a new project — your existing frames and designs are saved here.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => router.push("/dashboard/projects")}
        className="w-full flex items-center justify-center gap-2 py-2 rounded text-[11px] font-semibold font-mono uppercase tracking-wider bg-[#FAFAFA] text-[#09090B] hover:bg-[#E4E4E7] transition-colors cursor-pointer active:scale-[0.99]"
      >
        <FolderPlus className="size-3.5" />
        Create new project
      </button>
    </div>
  );
});

export default PromptLimitBanner;