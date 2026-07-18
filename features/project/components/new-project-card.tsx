import React, { memo } from "react";
import { Plus } from "lucide-react";

const NewProjectCard = memo(function NewProjectCard({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="group relative bg-[#18181B]/40 border border-dashed border-[#27272A] rounded-lg min-h-[233px] flex flex-col items-center justify-center gap-3 hover:border-amber-500/50 hover:bg-[#18181B]/80 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#020202] cursor-pointer active:scale-[0.99]"
    >
      <div className="w-8 h-8 rounded bg-[#18181B] border border-[#27272A] flex items-center justify-center group-hover:bg-amber-500/10 group-hover:border-amber-500/30 transition-all">
        <Plus className="size-4 text-[#71717A] group-hover:text-amber-500 transition-colors" />
      </div>
      <div className="text-center">
        <p className="text-xs font-medium text-[#A1A1AA] group-hover:text-[#E4E4E7] transition-colors">
          New project
        </p>
        <p className="text-[11px] text-[#71717A] mt-0.5">Start from scratch</p>
      </div>
    </button>
  );
});

export default NewProjectCard;