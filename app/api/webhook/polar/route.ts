/**
 * app/api/webhook/polar/route.ts
 *
 * Receives Polar subscription webhooks and drives the credit ledger. This is
 * the ONLY place credits are granted or plans changed — the checkout route just
 * starts a session; nothing is trusted until Polar confirms it here.
 *
 * Security & correctness:
 *  - The `Webhooks` adapter verifies the payload signature against
 *    POLAR_WEBHOOK_SECRET before any handler runs. An unsigned/forged request
 *    never reaches our grant logic.
 *  - Idempotency: Polar can redeliver the same event. We claim each event id in
 *    ProcessedWebhook (unique index) BEFORE granting; a duplicate insert throws
 *    (P2002) and we no-op. This is what stops a redelivery from double-granting.
 *  - The subscriber is resolved via `customer.externalId`, which the checkout
 *    route pinned to the Kinde user id server-side — so we never trust a
 *    client-supplied identity.
 *
 * Required env:
 *   POLAR_WEBHOOK_SECRET     Signing secret from the Polar webhook settings
 *   POLAR_PRODUCT_PRO        Polar product id → PRO plan
 *   POLAR_PRODUCT_ULTIMATE   Polar product id → ULTIMATE plan
 */

import { Webhooks } from "@polar-sh/nextjs";
import prisma from "@/lib/prisma";
import {
  grantSubscriptionCredits,
  downgradeToFree,
} from "@/features/credits/lib/credits";
import { Plan } from "@/lib/generated/prisma";

export const runtime = "nodejs";

// Map a Polar product id back to one of our plans.
function planForProduct(productId: string): Extract<Plan, "PRO" | "ULTIMATE"> | null {
  if (productId === process.env.POLAR_PRODUCT_PRO) return "PRO";
  if (productId === process.env.POLAR_PRODUCT_ULTIMATE) return "ULTIMATE";
  return null;
}

// Signals a duplicate claim inside a transaction so the enclosing $transaction
// rolls back cleanly (the grant it wrapped never happened, which is correct for
// a redelivery). Distinct from a real error, which must propagate so Polar
// retries.
class DuplicateEventError extends Error {}

/**
 * Build the idempotency key. Namespaced by event TYPE so an order id and a
 * subscription id can never collide in the shared `ProcessedWebhook.eventId`
 * unique index, and so a redelivered event of a given type is matched exactly
 * (order ids are unique per payment, keeping renewals distinct).
 */
function idempotencyKey(eventType: string, resourceId: string): string {
  return `${eventType}:${resourceId}`;
}

// Best-effort retention sweep for the idempotency ledger. Polar's redelivery
// window is days, so rows older than 30 days can never match a live redelivery
// and would otherwise grow the collection unbounded. Sampled (~5%) like
// pruneOldMessages so it isn't run on every webhook; no infra/TTL dependency.
async function maybePruneProcessedWebhooks(): Promise<void> {
  if (Math.random() > 0.05) return;
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  try {
    await prisma.processedWebhook.deleteMany({ where: { processedAt: { lt: cutoff } } });
  } catch (err) {
    console.error("[polar] failed to prune ProcessedWebhook", err);
  }
}

/**
 * Grant credits for a paid subscription order.
 *
 * We key on the ORDER, not the subscription: every payment — the initial
 * purchase AND each renewal (billing reason "subscription_cycle") — produces a
 * distinct order with a unique `order.id`, which is the correct idempotency key
 * and the correct trigger for an accumulating grant. Keying on the subscription
 * id would be wrong: it's stable across renewals, so renewal grants would be
 * skipped as "duplicates".
 */
async function applyOrder(order: any, eventId: string, eventType: string) {
  // Only subscription payments grant plan credits; ignore one-off orders.
  if (!order?.subscriptionId) {
    return;
  }

  const externalId: string | null = order?.customer?.externalId ?? null;
  const productId: string | undefined = order?.productId;

  if (!externalId || !productId) {
    console.warn("[polar] order missing externalId/productId", { eventId });
    return;
  }

  const plan = planForProduct(productId);
  if (!plan) {
    console.warn("[polar] unmapped product id", { productId, eventId });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { kindeId: externalId },
    select: { id: true },
  });
  if (!user) {
    console.warn("[polar] no local user for externalId", { externalId, eventId });
    return;
  }

  const nextRenewalAt = order?.subscription?.currentPeriodEnd
    ? new Date(order.subscription.currentPeriodEnd)
    : null;

  // Claim + grant in ONE transaction. The claim insert is the idempotency
  // compare-and-set (unique index → P2002 on redelivery); the grant runs on the
  // same tx. A crash/timeout anywhere in here rolls back BOTH, so we never
  // persist a claim without its grant — which previously meant Polar's
  // redelivery would no-op against the orphaned claim and lose the paid credits.
  // A duplicate (P2002) is swallowed; any other error propagates so the adapter
  // returns non-2xx and Polar redelivers.
  try {
    await prisma.$transaction(async (tx) => {
      try {
        await tx.processedWebhook.create({ data: { eventId, eventType } });
      } catch (err) {
        if ((err as { code?: string })?.code === "P2002") throw new DuplicateEventError();
        throw err;
      }
      await grantSubscriptionCredits({
        userId: user.id,
        plan,
        nextRenewalAt,
        polarCustomerId: order?.customerId ?? null,
        polarSubscriptionId: order?.subscriptionId ?? null,
        tx,
      });
    });
  } catch (err) {
    if (err instanceof DuplicateEventError) {
      console.log("[polar] duplicate order ignored", { eventId });
      return;
    }
    throw err;
  }

  console.log("[polar] granted credits", { userId: user.id, plan, eventId });
}

async function handleDowngrade(sub: any, eventId: string, eventType: string) {
  const externalId: string | null = sub?.customer?.externalId ?? null;
  if (!externalId) return;

  const user = await prisma.user.findUnique({
    where: { kindeId: externalId },
    select: { id: true },
  });
  if (!user) return;

  // Claim + downgrade in one transaction (see applyOrder for the rationale):
  // a crash between claim and downgrade rolls back both, so redelivery retries.
  // Keeps remaining (already-paid-for) credits; flips plan to FREE so the
  // FREE-plan guard blocks further generation.
  try {
    await prisma.$transaction(async (tx) => {
      try {
        await tx.processedWebhook.create({ data: { eventId, eventType } });
      } catch (err) {
        if ((err as { code?: string })?.code === "P2002") throw new DuplicateEventError();
        throw err;
      }
      await downgradeToFree(user.id, tx);
    });
  } catch (err) {
    if (err instanceof DuplicateEventError) return;
    throw err;
  }
  console.log("[polar] downgraded to FREE", { userId: user.id, eventId });
}

export const POST = Webhooks({
  webhookSecret: process.env.POLAR_WEBHOOK_SECRET!,

  // Fires on the initial purchase AND on every renewal payment. Each order has
  // a unique id, so grants accumulate correctly and idempotently: initial adds
  // the plan amount to 0, each renewal adds it to whatever balance remains.
  onOrderPaid: async (payload) => {
    await applyOrder(payload.data, idempotencyKey(payload.type, payload.data.id), payload.type);
    await maybePruneProcessedWebhooks();
  },

  // Subscription lifecycle:
  //  - canceled: user asked to cancel; access continues until period end, so we
  //    do NOT downgrade here (Polar sends "revoked" when it actually ends).
  //  - revoked: subscription has ended → downgrade to FREE now. Remaining
  //    already-paid-for credits are kept; the FREE guard blocks new generation.
  onSubscriptionRevoked: async (payload) => {
    await handleDowngrade(payload.data, idempotencyKey(payload.type, payload.data.id), payload.type);
    await maybePruneProcessedWebhooks();
  },
});
