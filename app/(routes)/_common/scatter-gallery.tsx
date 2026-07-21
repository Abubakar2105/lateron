/**
 * ScatterGallery — a clean, static masonry of real Lateron outputs.
 *
 * No motion, no cropping: every mockup is shown in full at its real aspect
 * ratio so a visitor can take them all in at a glance. A CSS multi-column
 * masonry (2 cols on mobile, 3 on md, 4 on large) keeps portrait phone screens
 * and landscape dashboards sitting together naturally without letterboxing.
 *
 * Pure CSS, so this stays a Server Component with zero client JS. Each tile
 * lifts slightly on hover; next/image keeps lazy loading and explicit
 * dimensions (no layout shift).
 */

import Image from "next/image";

export interface ScatterItem {
  img: string;
  width: number;
  height: number;
  /** Alt text — the design shown, for a11y + SEO. */
  alt: string;
}

export default function ScatterGallery({ items }: { items: ScatterItem[] }) {
  return (
    <div className="px-5 sm:px-8 md:px-12 max-w-[1480px] mx-auto [column-count:2] md:[column-count:3] lg:[column-count:4] [column-gap:18px]">
      {items.map((item) => (
        <div
          key={item.img}
          className="mb-[18px] break-inside-avoid rounded-2xl overflow-hidden border border-[#2A2A2A] bg-[#000000] shadow-[0_16px_44px_-24px_rgba(0,0,0,0.85)] transition-all duration-300 hover:border-[#3A3A3A] hover:-translate-y-1"
        >
          <Image
            src={item.img}
            alt={item.alt}
            width={item.width}
            height={item.height}
            sizes="(max-width: 768px) 45vw, (max-width: 1024px) 30vw, 340px"
            className="w-full h-auto object-cover select-none"
          />
        </div>
      ))}
    </div>
  );
}
