import React, { memo } from "react";
import Image from "next/image";
import { ImageIcon } from "lucide-react";

// The dashboard preview is now a single per-project canvas snapshot (captured
// client-side on first generation), not a mosaic of per-frame thumbnails.
// `thumbnail` is a Cloudinary delivery URL, or null until a project has captured
// one (older/empty projects, or capture-failed ones, show a placeholder).

// Card tiles render at ~160px tall across a 1–4 column grid, so this drives
// next/image's srcset to avoid shipping more pixels than the tile needs.
const TILE_SIZES = "(max-width: 768px) 90vw, (max-width: 1280px) 45vw, 22vw";

const ProjectThumbnail = memo(function ProjectThumbnail({
  thumbnail,
}: {
  thumbnail?: string | null;
}) {
  if (!thumbnail) {
    return (
      <div className="h-40 w-full relative overflow-hidden bg-[#09090B]">
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.8) 1px, transparent 0)",
            backgroundSize: "16px 16px",
          }}
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
          <ImageIcon className="size-4 text-[#27272A]" />
          <span className="text-[10px] text-[#71717A] font-medium tracking-wider font-mono uppercase">
            No preview
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="h-40 w-full relative overflow-hidden">
      <Image
        src={thumbnail}
        alt=""
        fill
        sizes={TILE_SIZES}
        className="object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/80 to-transparent" />
    </div>
  );
});

export default ProjectThumbnail;
