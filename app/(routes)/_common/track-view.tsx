"use client";

/**
 * Fires a one-shot Umami event the first time its children scroll into view.
 *
 * Why: the landing page is a Server Component and click events alone can't tell
 * you how *far down* visitors get. Wrapping a section in <TrackView> answers
 * "did they even reach pricing / the FAQ?" — the difference between "nobody
 * wants the plan" and "nobody ever saw the plan". Uses IntersectionObserver,
 * disconnects after the first hit so it reports reach, not dwell.
 */

import { useEffect, useRef } from "react";
import { trackEvent } from "@/lib/umami";

export default function TrackView({
  event,
  threshold = 0.4,
  children,
}: {
  event: string;
  threshold?: number;
  // Optional: with children, wraps them and fires when they enter view; on its
  // own (self-closing) it's a zero-height sentinel marking a scroll depth.
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const firedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || firedRef.current) return;

    // No IntersectionObserver (very old browser) → skip silently rather than
    // block render. Better to lose one analytics event than to break the page.
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !firedRef.current) {
          firedRef.current = true;
          trackEvent(event);
          observer.disconnect();
        }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [event, threshold]);

  return <div ref={ref}>{children}</div>;
}
