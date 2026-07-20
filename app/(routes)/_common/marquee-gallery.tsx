/**
 * MarqueeGallery — continuous right-to-left showcase strip.
 *
 * A single horizontal row of mockups that scrolls itself leftward forever. The
 * item list is rendered twice back-to-back and the track is animated from 0 to
 * -50% (see the `animate-marquee` keyframes in globals.css), so the second copy
 * seamlessly takes over as the first scrolls out — no visible seam or reset.
 *
 * Pure CSS animation (transform only, compositor-friendly) so this stays a
 * Server Component with zero client JS. Reduced-motion users get a static,
 * horizontally-scrollable row. Images keep next/image's default lazy loading,
 * so only the ones near the viewport fetch — not the whole strip at once.
 */

import Image from "next/image";

export interface GalleryItem {
  label: string;
  title: string;
  desc: string;
  img: string;
  width: number;
  height: number;
}

export default function MarqueeGallery({ items }: { items: GalleryItem[] }) {
  // Duplicate the set so the -50% translate lands exactly on the start of the
  // second copy, giving an unbroken loop. aria-hidden on the clone keeps screen
  // readers from announcing every mockup twice.
  return (
    <div className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)]">
      <div className="flex w-max gap-[18px] animate-marquee">
        {items.map((item) => (
          <GalleryImage key={item.img} item={item} />
        ))}
        {items.map((item) => (
          <GalleryImage key={`clone-${item.img}`} item={item} ariaHidden />
        ))}
      </div>
    </div>
  );
}

function GalleryImage({ item, ariaHidden }: { item: GalleryItem; ariaHidden?: boolean }) {
  return (
    <div
      aria-hidden={ariaHidden}
      className="shrink-0 h-[240px] sm:h-[320px] md:h-[380px] rounded-[20px] overflow-hidden"
    >
      <Image
        src={item.img}
        alt={ariaHidden ? "" : `${item.title} — ${item.desc}, a UI mockup made with Lateron`}
        width={item.width}
        height={item.height}
        sizes="(max-width: 768px) 60vw, 480px"
        className="h-full w-auto object-cover rounded-[20px]"
      />
    </div>
  );
}
