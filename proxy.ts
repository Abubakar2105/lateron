import { clerkMiddleware } from "@clerk/nextjs/server";
import "@/lib/clerk-direct";

// clerkMiddleware() must run so Clerk can attach session state to requests, but
// per Clerk's guidance auth is NO LONGER gated here — path-based gating can
// diverge from how Next.js routes requests. Real enforcement lives on each
// protected resource (see app/(routes)/dashboard/layout.tsx via auth.protect()
// and the API routes via getDbUserId).
//
// The block below is a PURE PERFORMANCE OPTIMIZATION: it spares signed-out
// visitors a slower client-side redirect by bouncing them to sign-in early. It
// is NOT access control — removing it never exposes data, it only affects
// perceived load time. The resource-level checks remain authoritative.
export default clerkMiddleware(async (auth, req) => {
  const { pathname } = req.nextUrl;
  const isDashboard = pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isProject = pathname === "/project" || pathname.startsWith("/project/");
  if (isDashboard || isProject) {
    const { isAuthenticated, redirectToSignIn } = await auth();
    if (!isAuthenticated) return redirectToSignIn();
  }
});

export const config = {
  // clerkMiddleware must run on every route where auth() or Clerk components
  // are used — the public landing page ("/", which calls auth()) and all API
  // routes (getDbUserId → auth()) included. Clerk's recommended matcher: skip
  // Next.js internals and static files, always run on API/proxy routes.
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
