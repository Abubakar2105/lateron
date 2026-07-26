/**
 * app/(auth)/_common/clerk-errors.ts
 *
 * Clerk's resource methods reject with a ClerkAPIResponseError that carries an
 * `errors` array (each with a human-readable `longMessage`/`message`). These
 * helpers pull a friendly string out for display without leaking a raw stack.
 */

type ClerkFieldError = {
  code?: string;
  message?: string;
  longMessage?: string;
  meta?: { paramName?: string };
};

function getClerkErrors(err: unknown): ClerkFieldError[] {
  if (err && typeof err === "object" && "errors" in err) {
    const arr = (err as { errors?: unknown }).errors;
    if (Array.isArray(arr)) return arr as ClerkFieldError[];
  }
  return [];
}

/** First global (form-level) error message, falling back to a generic line. */
export function globalClerkError(err: unknown): string {
  const first = getClerkErrors(err)[0];
  return (
    first?.longMessage ??
    first?.message ??
    "Something went wrong. Please try again."
  );
}

/** Map field-scoped Clerk errors by their param name (e.g. "email_address", "password", "code"). */
export function fieldClerkErrors(err: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  for (const e of getClerkErrors(err)) {
    const key = e.meta?.paramName;
    if (key && !out[key]) out[key] = e.longMessage ?? e.message ?? "Invalid value";
  }
  return out;
}
