/**
 * lib/credits.ts
 *
 * All credit logic lives here. Import these functions in API routes —
 * never inline credit math in route handlers.
 *
 * Credit rules:
 *   FREE      →  0 credits (must subscribe — no free tier usage)
 *   PRO       →  +50 credits per billing period
 *   ULTIMATE  →  +200 credits per billing period
 *
 * Credits ACCUMULATE. On each Polar renewal the plan amount is *added* to the
 * current balance (unused credits never vanish). There is no monthly reset —
 * balance only changes via: spend (deductCredits), refund (refundCredits), and
 * Polar webhook grants (grantSubscriptionCredits). creditsResetAt is stored for
 * display only (next renewal date), never used to zero out credits.
 *
 * Cost per operation:
 *   1 credit per 2,000 output tokens, charged proportionally.
 */

import prisma from "@/lib/prisma"

import { Plan, TransactionType, Prisma } from "@/lib/generated/prisma";
import {
  isSignupPromotionActive,
  SIGNUP_PROMOTION_CREDITS,
} from "@/features/credits/lib/signup-promotion";

// The interactive-transaction client Prisma hands to a `$transaction(async tx …)`
// callback. Functions that must run inside a caller-owned transaction accept this
// so the caller can compose several writes (e.g. an idempotency claim + a grant)
// into one atomic unit.
type PrismaTxClient = Prisma.TransactionClient;

// ─── Constants ────────────────────────────────────────────────────────────────

export const PLAN_CREDITS: Record<any, any> = {
  FREE: 0,
  PRO: 50,
  ULTIMATE: 200,
};

export const OUTPUT_TOKENS_PER_CREDIT = 2_000;

export function creditsForOutputTokens(outputTokens: number): number {
  return Math.max(0, outputTokens) / OUTPUT_TOKENS_PER_CREDIT;
}

export type CreditOperation = "GENERATE" | "EDIT";

export interface CreditReservation {
  amount: number;
  maxOutputTokens: number;
}

// ─── Types ────────────────────────────────────────────────────────────────────

export type CreditCheckResult =
  | { ok: true; balance: number }
  | { ok: false; reason: "NO_PLAN" | "INSUFFICIENT_CREDITS"; balance: number };

export type DeductResult =
  | { ok: true; balance: number }
  | { ok: false; reason: "NO_PLAN" | "INSUFFICIENT_CREDITS"; balance: number };

// ─── User sync / upsert ───────────────────────────────────────────────────────

/**
 * Called on every authenticated request.
 * Creates the user row if it doesn't exist yet (first Clerk login).
 * Does NOT reset credits here — that happens on plan activation.
 */
export async function syncClerkUser(params: {
  clerkId: string;
  email: string;
  name?: string | null;
}) {
  return prisma.user.upsert({
    where: { clerkId: params.clerkId },
    create: {
      clerkId: params.clerkId,
      email: params.email,
      name: params.name ?? null,
      plan: "FREE",
      credits: isSignupPromotionActive() ? SIGNUP_PROMOTION_CREDITS : 0,
    },
    update: {
      email: params.email,
      name: params.name ?? null,
    },
  });
}

// ─── Credit check (read-only, no side effects) ────────────────────────────────

/**
 * Check whether a user can afford an operation without deducting anything.
 * Use this for pre-flight UI checks (e.g. disabling the Generate button).
 */
export async function checkCredits(
  userId: string,
  _operation: CreditOperation
): Promise<CreditCheckResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true, credits: true, creditsResetAt: true },
  });

  if (!user) return { ok: false, reason: "NO_PLAN", balance: 0 };

  const balance = user.credits;

  if (balance <= 0) {
    return { ok: false, reason: "INSUFFICIENT_CREDITS", balance };
  }

  return { ok: true, balance };
}

export async function reserveCredits(params: {
  userId: string;
  operation: CreditOperation;
  availableCredits: number;
  description?: string;
  frameId?: string;
}): Promise<(DeductResult & { reservation?: CreditReservation })> {
  const amount = Math.max(0, params.availableCredits);
  if (amount === 0) {
    return { ok: false, reason: "INSUFFICIENT_CREDITS", balance: 0 };
  }

  const result = await deductCredits({ ...params, amount });
  if (!result.ok) return result;

  return {
    ...result,
    reservation: {
      amount,
      maxOutputTokens: Math.max(1, Math.floor(amount * OUTPUT_TOKENS_PER_CREDIT)),
    },
  };
}

export async function settleCreditReservation(params: {
  userId: string;
  operation: CreditOperation;
  reservedAmount: number;
  outputTokens: number;
  frameId?: string;
}) {
  const chargedAmount = Math.min(
    Math.max(0, params.reservedAmount),
    creditsForOutputTokens(params.outputTokens)
  );
  const unusedAmount = Math.max(0, params.reservedAmount - chargedAmount);

  if (unusedAmount > 0) {
    await refundCredits({
      userId: params.userId,
      operation: params.operation,
      amount: unusedAmount,
      description: "Unused generation credit reservation",
      frameId: params.frameId,
    });
  }

  return { chargedAmount, unusedAmount };
}

// ─── Credit deduction (atomic) ────────────────────────────────────────────────

/**
 * Atomically deduct credits and write a transaction record.
 *
 * Concurrency safety: MongoDB serializes single-document updates, so a
 * conditional `updateMany` with a `credits: { gte: cost }` guard performs the
 * balance check and decrement as one atomic operation — two concurrent calls
 * cannot both pass the guard and double-spend. We inspect the returned
 * `count`: 0 means the guard failed (insufficient balance at write time), so
 * no transaction row is written.
 *
 * Note: `updateMany` returning `count: 0` does NOT throw — the previous
 * try/catch approach never detected conflicts and always wrote the
 * transaction row, which is how double-spends slipped through.
 */
export async function deductCredits(params: {
  userId: string;
  operation: CreditOperation;
  amount: number;
  description?: string;
  frameId?: string;
}): Promise<DeductResult> {
  const { userId, operation, amount, description, frameId } = params;
  const cost = Math.max(0, amount);

  const transactionType: TransactionType =
    operation === "GENERATE" ? "GENERATE" : "EDIT";

  try {
    const balanceAfter = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: { id: userId, credits: { gte: cost } },
        data: { credits: { decrement: cost } },
      });
      if (updated.count === 0) throw new InsufficientCreditsError();

      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { credits: true },
      });
      const newBalance = user?.credits ?? 0;

      await tx.transaction.create({
        data: {
          userId,
          type: transactionType,
          amount: -cost,
          balanceAfter: newBalance,
          description: description ?? defaultDescription(operation),
          frameId: frameId ?? null,
        },
      });

      return newBalance;
    });

    return { ok: true, balance: balanceAfter };
  } catch (error) {
    if (!(error instanceof InsufficientCreditsError)) throw error;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { credits: true },
    });
    return { ok: false, reason: "INSUFFICIENT_CREDITS", balance: user?.credits ?? 0 };
  }
}

class InsufficientCreditsError extends Error {}

// ─── Credit refund (failed generation) ───────────────────────────────────────

/**
 * Refund credits when a generation fails after being deducted.
 * Always succeeds (no concurrency check needed for additions).
 *
 * IDEMPOTENCY: this is intentionally NOT idempotent — it increments and writes a
 * REFUND row every call. That's correct for the current single-caller flow (the
 * generate route refunds exactly once per failed deduction). The optional
 * `frameId` ties the refund row back to the operation it reverses for audit
 * traceability. If refund callers ever multiply (retries, a second caller), add
 * a unique guard keyed on the originating debit so a duplicate refund can't
 * over-credit.
 */
export async function refundCredits(params: {
  userId: string;
  operation: CreditOperation;
  amount: number;
  description?: string;
  frameId?: string;
}) {
  const { userId, operation, amount, description, frameId } = params;
  const refundAmount = Math.max(0, amount);

  // Balance change + audit row in one transaction so they can't diverge, and so
  // the REFUND row's balanceAfter always reflects the committed post-refund
  // balance rather than a value read outside the write.
  await prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: userId },
      data: { credits: { increment: refundAmount } },
      select: { credits: true },
    });

    await tx.transaction.create({
      data: {
        userId,
        type: "REFUND",
        amount: refundAmount,
        balanceAfter: updated.credits,
        description: description ?? `Refund: failed ${operation.toLowerCase()}`,
        frameId: frameId ?? null,
      },
    });
  });
}

// ─── Subscription credit grant (Polar webhook) ──────────────────────────────

/**
 * Called from the Polar webhook when a subscription becomes active or renews.
 *
 * ACCUMULATION MODEL: the plan's credit amount is *added* to the current
 * balance — unused credits are never wiped. First activation on a FREE user
 * with 0 credits therefore yields exactly the plan amount; a renewal for a user
 * who still has, say, 12 credits left yields 12 + planAmount.
 *
 * Idempotency is the caller's responsibility: the webhook route claims each
 * Polar event id in ProcessedWebhook (unique index) before calling this, so a
 * redelivered event never double-grants. The balance change and the audit row
 * are written in one $transaction so they can't diverge.
 *
 * `nextRenewalAt` is stored on creditsResetAt for display only (it does not
 * trigger any reset).
 */
export async function grantSubscriptionCredits(params: {
  userId: string;
  plan: Extract<Plan, "PRO" | "ULTIMATE">;
  nextRenewalAt: Date | null;
  polarCustomerId?: string | null;
  polarSubscriptionId?: string | null;
  // When provided, the grant runs on this transaction client instead of opening
  // its own. The webhook passes the same transaction that inserts the
  // idempotency claim, so a crash between claim and grant rolls back BOTH — the
  // claim never persists without the grant, so Polar's redelivery cleanly
  // retries instead of no-opping against an orphaned claim (lost paid credits).
  tx?: PrismaTxClient;
}) {
  const { userId, plan, nextRenewalAt, polarCustomerId, polarSubscriptionId, tx } = params;
  const grant = PLAN_CREDITS[plan];

  // Balance change + audit row must be atomic so they can never diverge: if the
  // audit insert fails, the credit increment rolls back too. Reuse the caller's
  // transaction when given (see `tx` above), otherwise open our own.
  const run = async (client: PrismaTxClient) => {
    const updated = await client.user.update({
      where: { id: userId },
      data: {
        plan,
        credits: { increment: grant },
        creditsResetAt: nextRenewalAt,
        ...(polarCustomerId ? { polarCustomerId } : {}),
        ...(polarSubscriptionId ? { polarSubscriptionId } : {}),
      },
      select: { credits: true },
    });

    await client.transaction.create({
      data: {
        userId,
        type: "TOPUP",
        amount: grant,
        balanceAfter: updated.credits,
        description: `${plan} subscription credit grant (+${grant})`,
      },
    });

    return updated.credits;
  };

  const balance = tx ? await run(tx) : await prisma.$transaction(run);
  return { balance };
}

/**
 * Downgrade a user to FREE (subscription cancelled / revoked / payment failed).
 *
 * We deliberately DO NOT zero the credit balance here — the accumulation model
 * means the user already paid for those credits, so they keep whatever remains
 * but can no longer generate (the FREE-plan guard in deduct/check blocks it).
 * The Polar subscription id is cleared so a later re-subscribe starts clean.
 */
export async function downgradeToFree(userId: string, tx?: PrismaTxClient) {
  const client = tx ?? prisma;
  await client.user.update({
    where: { id: userId },
    data: {
      plan: "FREE",
      creditsResetAt: null,
      polarSubscriptionId: null,
    },
  });
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function defaultDescription(operation: CreditOperation): string {
  return operation === "GENERATE" ? "Image generation" : "Image edit";
}

// ─── Fetch user credit info (for API responses / UI) ─────────────────────────

/**
 * Pure builder for the credit-info payload. Use this when the plan/credits are
 * already in hand (e.g. right after a deduction) to avoid a redundant DB read.
 */
export function buildCreditInfo(user: {
  id: string;
  plan: Plan;
  credits: number;
  creditsResetAt: Date | null;
}) {
  return {
    userId: user.id,
    plan: user.plan,
    credits: user.credits,
    maxCredits: PLAN_CREDITS[user.plan],
    creditsResetAt: user.creditsResetAt,
    canGenerate: user.credits > 0,
    canEdit: user.credits > 0,
  };
}

export async function getUserCreditInfo(clerkId: string) {
  const user = await prisma.user.findUnique({
    where: { clerkId },
    select: {
      id: true,
      plan: true,
      credits: true,
      creditsResetAt: true,
    },
  });
  if (!user) return null;

  return buildCreditInfo(user);
}

export type UserCreditInfo = NonNullable<Awaited<ReturnType<typeof getUserCreditInfo>>>;