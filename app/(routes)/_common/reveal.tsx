"use client";

/**
 * Reveal — scroll-triggered micro animation wrapper.
 *
 * Uses a single IntersectionObserver to fade + slide its child up as it enters
 * the viewport. The hidden state lives in globals.css keyed off `data-reveal-ready`,
 * which we only set on mount — so if JS never runs (or reduced-motion is on),
 * the content stays fully visible. Reveal is one-shot: once shown it unobserves,
 * so scrolling back up won't replay it.
 */

import React, { useEffect, useRef, useState } from "react";

interface RevealProps {
  children: React.ReactNode;
  /** ms delay before this element animates in — used to stagger siblings. */
  delay?: number;
  /** wrapper element tag; defaults to a div. */
  as?: "div" | "section" | "li";
  className?: string;
}

export default function Reveal({
  children,
  delay = 0,
  as = "div",
  className,
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Respect reduced-motion: skip observing, leave content visible.
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    // Mark ready so the CSS hidden-state applies only now that we can animate.
    el.dataset.revealReady = "true";

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const Tag = as;

  return (
    <Tag
      ref={ref as React.Ref<never>}
      data-revealed={revealed ? "true" : "false"}
      style={delay ? ({ "--reveal-delay": `${delay}ms` } as React.CSSProperties) : undefined}
      className={className}
    >
      {children}
    </Tag>
  );
}
