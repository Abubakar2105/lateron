/**
 * instrumentation.ts
 *
 * Runs once when a Next.js server instance boots, before it serves any request.
 * We use it to fail fast on missing/invalid environment variables (see lib/env.ts)
 * so a misconfigured production deploy dies at startup with a clear, named error
 * — instead of throwing opaque `POLAR_ACCESS_TOKEN!`-style errors at request time.
 */

export async function register() {
  // Keep Clerk on the direct Frontend API even if a worker starts before layout.
  process.env.CLERK_DISABLE_AUTO_PROXY = "true";

  // Only validate on the Node.js runtime. The Edge runtime (middleware) doesn't
  // have access to the server-only secrets and would false-positive.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("@/lib/env").then((m) => m.validateEnv());
  }
}
