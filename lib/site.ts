/**
 * lib/site.ts
 *
 * Single source of truth for the canonical site origin and static site
 * metadata. Shared by the root layout (OG/Twitter absolute URLs, canonical),
 * `app/sitemap.ts`, and `app/robots.ts` so they can never disagree on the
 * origin — a mismatch there quietly breaks canonical tags and sitemap URLs.
 */

/** Canonical production origin for Lateron. */
export const CANONICAL_SITE_URL = "https://lateron.later-on.app";

/**
 * Resolve the canonical site origin. Prefer an explicit NEXT_PUBLIC_SITE_URL,
 * then the production custom domain, and only fall back to localhost in
 * development — so production metadata never points at localhost or a
 * *.vercel.app deployment host. Returned without a trailing slash.
 */
export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.NODE_ENV === "production" ? CANONICAL_SITE_URL : "") ||
    "http://localhost:3000";
  return raw.replace(/\/$/, "");
}

export const SITE_NAME = "Lateron";

// Real content-modified dates (ISO yyyy-mm-dd), used for sitemap `lastModified`
// and visible "last updated" stamps. Stamping every build with `new Date()`
// lies to crawlers — it marks unchanged pages as freshly modified, a signal
// they learn to distrust. Bump the relevant entry only when that page's actual
// content changes. `default` covers pages without a specific entry.
export const CONTENT_UPDATED: Record<string, string> & { default: string } = {
  default: "2026-07-22",
  "/": "2026-07-22",
  "/alternatives": "2026-07-22",
  "/alternatives/uizard": "2026-07-22",
  "/alternatives/ux-pilot": "2026-07-22",
  "/alternatives/banani": "2026-07-22",
  "/alternatives/ux-magic": "2026-07-22",
  "/alternatives/visily": "2026-07-22",
  "/alternatives/screensdesign": "2026-07-22",
};

/** Resolve the content-updated date for a path, falling back to `default`. */
export function contentUpdated(path: string): string {
  return CONTENT_UPDATED[path] ?? CONTENT_UPDATED.default;
}

export const SITE_DESCRIPTION =
  "Describe your vision in plain text and Lateron generates high-fidelity, ready-to-share interactive interfaces in seconds.";
