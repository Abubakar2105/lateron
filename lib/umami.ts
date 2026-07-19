/**
 * lib/umami.ts
 *
 * Thin, SSR-safe wrapper around the Umami tracker loaded in app/layout.tsx.
 *
 * `data-umami-event` attributes cover simple clicks declaratively. This helper
 * is for the cases those can't reach: events fired from effects (a section
 * scrolling into view, a post-login arrival) or clicks that need extra event
 * data (the prompt length on Generate). Umami loads async with strategy
 * "afterInteractive", so `window.umami` may be undefined for the first paint —
 * every call is guarded and silently no-ops rather than throwing into render.
 */

type UmamiData = Record<string, string | number | boolean>;

interface UmamiTracker {
  track: (event: string, data?: UmamiData) => void;
}

declare global {
  interface Window {
    umami?: UmamiTracker;
  }
}

/** Fire a named Umami event. No-ops if the tracker hasn't loaded yet. */
export function trackEvent(event: string, data?: UmamiData): void {
  if (typeof window === "undefined") return;
  try {
    window.umami?.track(event, data);
  } catch {
    // Tracker missing / blocked by an ad blocker — analytics must never break
    // the page, so swallow.
  }
}
