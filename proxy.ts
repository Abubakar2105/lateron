import { withAuth } from "@kinde-oss/kinde-auth-nextjs/middleware";

// Route protection is handled entirely by Kinde's `withAuth`: any path not in
// `publicPaths` requires a valid session, and unauthenticated requests are
// redirected to the login flow automatically. We deliberately do NOT pass a
// custom callback that calls `getKindeServerSession()` here — that helper reads
// cookies via `next/headers`, which is not allowed in middleware and throws
// "Next.js navigation API is not allowed to be used in Pages Router".
//
// The "logged-in user visiting the landing page → dashboard" redirect can't
// live here (withAuth skips its callback for public paths), so it's done in the
// landing page's server component instead (app/(routes)/page.tsx).
export default withAuth({
  isReturnToCurrentPage: true,
  // `/` is exact-match; every other entry is a startsWith prefix (Kinde's
  // isPublicPathMatch). These endpoints are called server-to-server with NO
  // session, so they must bypass the login redirect:
  //  - /api/webhook/polar: authenticated by Polar's signature (POLAR_WEBHOOK_SECRET),
  //    which is stronger than a session cookie for a machine caller.
  //  - /api/health: a public liveness probe by design.
  //  - /alternatives: the public SEO/GEO comparison hub + its per-competitor
  //    pages (/alternatives/[slug]). As a startsWith prefix this covers every
  //    slug. Must be public or the login redirect makes them uncrawlable,
  //    defeating the whole point of the pages.
  //  - /sitemap.xml, /robots.txt: crawler-facing metadata routes. They aren't
  //    excluded by the matcher's extension list (which omits xml/txt), so they
  //    pass through withAuth and must be whitelisted or the login redirect
  //    makes them unreachable by crawlers.
  //  - /md: the Markdown twins of the public pages (/md, /md/alternatives,
  //    /md/alternatives/[slug]), served for AI crawlers. Same rationale as the
  //    metadata routes — must be public or the login redirect hides them.
  publicPaths: [
    "/",
    "/alternatives",
    "/md",
    "/api/webhook",
    "/api/health",
    "/sitemap.xml",
    "/robots.txt",
  ],
});

export const config = {
  matcher: [
    "/((?!_next|api/auth|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|txt)).*)",
  ],
};
