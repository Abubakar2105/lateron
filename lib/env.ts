/**
 * lib/env.ts
 *
 * Fail-fast validation of required server environment variables.
 *
 * Called once at server startup from `instrumentation.ts` so a missing or
 * malformed secret surfaces as a clear, named boot error — not an opaque
 * request-time failure deep inside the Polar/Cloudinary SDKs (which previously
 * used non-null assertions like `process.env.POLAR_ACCESS_TOKEN!`).
 *
 * NOTE: this validates presence, not correctness — a wrong-but-present secret
 * still fails at request time. Cloudinary is intentionally optional (the app
 * falls back to inline data URLs when it's unset), so it is NOT required here.
 */

import { z } from "zod";

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  OPENAI_API_KEY: z.string().min(1, "OPENAI_API_KEY is required"),

  // Clerk auth. The publishable key is client-safe (NEXT_PUBLIC_) but still
  // required for the SDK to boot; the secret key authenticates server calls.
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().min(1),
  CLERK_SECRET_KEY: z.string().min(1),
  // Polar billing — asserted with `!` at module load in the checkout/portal/
  // webhook routes, so validate them here to fail fast instead.
  POLAR_ACCESS_TOKEN: z.string().min(1),
  POLAR_WEBHOOK_SECRET: z.string().min(1),
  POLAR_PRODUCT_PRO: z.string().min(1),
  POLAR_PRODUCT_ULTIMATE: z.string().min(1),
});

/**
 * Validate `process.env` against the schema. Throws a single aggregated error
 * listing every missing/invalid key. Call once at startup.
 */
export function validateEnv(): void {
  const result = serverEnvSchema.safeParse(process.env);
  if (!result.success) {
    const missing = Object.entries(result.error.flatten().fieldErrors)
      .map(([key, errs]) => `  - ${key}: ${errs?.[0] ?? "invalid"}`)
      .join("\n");
    throw new Error(
      `Invalid or missing environment variables:\n${missing}\n` +
        `See .env.example for the full list.`
    );
  }
}
