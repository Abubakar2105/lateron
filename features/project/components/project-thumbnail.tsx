import React, { memo } from "react";
import { Code2 } from "lucide-react";

const ProjectThumbnail = memo(function ProjectThumbnail() {
  return (
    <div className="relative h-40 w-full overflow-hidden bg-[#09090B]">
      <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: "linear-gradient(#71717A 1px, transparent 1px), linear-gradient(90deg, #71717A 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
        <Code2 className="size-5 text-amber-500/70" />
        <span className="text-[10px] font-mono font-medium uppercase tracking-wider text-[#71717A]">HTML project</span>
      </div>
    </div>
  );
});

export default ProjectThumbnail;
