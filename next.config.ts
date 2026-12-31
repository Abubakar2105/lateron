import type { NextConfig } from "next";

// Baseline security headers applied to every response. These are conservative
// and framework-safe; a full Content-Security-Policy is intentionally left out
// for now because the app renders data:/blob: images and inline styles, which a
// strict CSP would break without report-only tuning first.
const securityHeaders = [
  // Force HTTPS for two years, including subdomains. Harmless on localhost
  // (browsers ignore HSTS over http), so no dev caveat needed.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  // Stop MIME sniffing.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Don't leak full URLs to third parties on navigation.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Disallow being framed by other origins (clickjacking).
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // Drop powerful features the app doesn't use.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // Clerk auto-proxies the Frontend API through /__clerk when the Vercel
  // production hostname is *.vercel.app. The live app is served from
  // lateron.later-on.app, a subdomain of the Clerk instance later-on.app, so
  // the browser can talk to clerk.later-on.app directly. Leaving auto-proxy on
  // makes the client request /__clerk on the custom domain, where middleware
  // does not enable the proxy (hostname is not *.vercel.app) and Vercel 404s.
  env: {
    CLERK_DISABLE_AUTO_PROXY: "true",
  },

  // Tree-shake barrel-file imports for large icon/UI packages so a
  // `import { X } from "lucide-react"` pulls only X's module instead of
  // evaluating the whole barrel. Cuts bundle size and dev compile time.
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts", "radix-ui"],
  },

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
