/**
 * features/credits/lib/pending-plan.ts
 *
 * Carries a plan choice made on the (logged-out) landing page across the Clerk
 * signup round-trip and into a Polar checkout.
 *
 * Why this exists: the landing pricing buttons ("Get started with Pro/Ultimate")
 * only sent visitors through signup and dropped them on /dashboard/projects —
 * the purchase intent was lost, so a click-to-buy never became a checkout. We
 * mirror features/project/lib/pending-prompt.ts: stash the plan before the login
 * redirect, claim it once on arrival, and send the user straight to checkout.
 *
 * Why localStorage: signup is a full navigation out to Clerk and back, so
 * component state and query caches are wiped. localStorage survives the OAuth
 * round-trip and is same-origin only. All access is SSR-guarded and wrapped so a
 * disabled/full localStorage never throws into the render path.
 */

const PENDING_PLAN_KEY = "lateron:pending-plan";

// Must match the plan ids the checkout route accepts (PRODUCT_BY_PLAN in
// app/api/checkout/route.ts). Anything else is ignored on claim.
export type PendingPlan = "PRO" | "ULTIMATE";
const VALID_PLANS: readonly PendingPlan[] = ["PRO", "ULTIMATE"];

function safeGet(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private mode / quota / disabled storage — the feature just no-ops.
  }
}

function safeRemove(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

/** Stash the chosen plan before redirecting to signup. No-op if unrecognized. */
export function setPendingPlan(plan: PendingPlan): void {
  if (VALID_PLANS.includes(plan)) safeSet(PENDING_PLAN_KEY, plan);
}

/**
 * Read AND clear the pending plan in one shot (claim semantics), so a refresh or
 * a second mount can't kick off a duplicate checkout. Returns a valid plan id or
 * null.
 */
export function claimPendingPlan(): PendingPlan | null {
  const value = safeGet(PENDING_PLAN_KEY);
  if (value) safeRemove(PENDING_PLAN_KEY);
  return value && VALID_PLANS.includes(value as PendingPlan)
    ? (value as PendingPlan)
    : null;
}
