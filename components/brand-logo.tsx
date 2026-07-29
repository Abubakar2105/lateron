import Image from "next/image";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  imageClassName?: string;
}

export default function BrandLogo({ className, imageClassName }: BrandLogoProps) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-2.5", className)}>
      <span className={cn("relative size-8 shrink-0 overflow-hidden rounded-lg bg-[#F7EEDF]", imageClassName)}>
        <Image
          src="/brand.webp"
          alt=""
          fill
          sizes="32px"
          className="object-cover"
        />
      </span>
      <span className="truncate font-sans text-[15px] font-semibold text-[#FAFAFA]">
        Lateron<span className="text-[#FFB800]">.</span>
      </span>
    </span>
  );
}
