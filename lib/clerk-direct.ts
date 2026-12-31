/**
 * Clerk auto-proxies the Frontend API through /__clerk when a production
 * pk_live key is used and VERCEL_PROJECT_PRODUCTION_URL is *.vercel.app.
 * Lateron is served from lateron.later-on.app, a subdomain of the Clerk
 * instance later-on.app, so the browser should load clerk.later-on.app
 * directly. Import this module before ClerkProvider / clerkMiddleware.
 */
process.env.CLERK_DISABLE_AUTO_PROXY = "true";
