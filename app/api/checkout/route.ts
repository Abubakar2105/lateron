/**
 * app/api/checkout/route.ts
 *
 * Starts a Polar checkout for a subscription plan. This is a GET handler (the
 * Polar adapter performs the redirect to Polar's hosted checkout).
 *
 * Security: the customer identity is derived from the Kinde session and pinned
 * to the checkout via `customerExternalId` / `customerEmail`. The client only
 * chooses which product to buy — it can never spoof who the purchase is for, so
 * the webhook can trust `externalCustomerId` when granting credits.
 *
 * Required env:
 *   POLAR_ACCESS_TOKEN            Polar organization access token
 *   POLAR_SERVER                  "sandbox" | "production" (defaults to sandbox)
 *   POLAR_PRODUCT_PRO             Polar product id for the Pro plan
 *   POLAR_PRODUCT_ULTIMATE        Polar product id for the Ultimate plan
 *   POLAR_SUCCESS_URL             Post-checkout redirect (e.g. .../dashboard/upgrade?checkout=success)
 */

import { NextRequest, NextResponse } from "next/server";
import { Checkout } from "@polar-sh/nextjs";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";

// Map our plan ids to configured Polar product ids.
const PRODUCT_BY_PLAN: Record<string, string | undefined> = {
  PRO: process.env.POLAR_PRODUCT_PRO,
  ULTIMATE: process.env.POLAR_PRODUCT_ULTIMATE,
};

const checkoutHandler = Checkout({
  accessToken: process.env.POLAR_ACCESS_TOKEN!,
  successUrl: process.env.POLAR_SUCCESS_URL,
  server: (process.env.POLAR_SERVER as "sandbox" | "production") ?? "sandbox",
  theme: "dark",
});

export async function GET(req: NextRequest) {
  const { getUser, isAuthenticated } = getKindeServerSession();

  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const kindeUser = await getUser();
  if (!kindeUser?.id || !kindeUser.email) {
    return NextResponse.json({ error: "Invalid session" }, { status: 400 });
  }

  // Resolve product from the requested plan; reject anything unrecognized so a
  // client can't pass an arbitrary Polar product id.
  const plan = (req.nextUrl.searchParams.get("plan") ?? "").toUpperCase();
  const productId = PRODUCT_BY_PLAN[plan];
  if (!productId) {
    return NextResponse.json(
      { error: "Unknown or unsupported plan." },
      { status: 400 }
    );
  }

  // Rebuild the query the Polar adapter expects, injecting the server-trusted
  // customer identity. We overwrite any client-supplied customer params.
  const url = new URL(req.url);
  url.searchParams.set("products", productId);
  url.searchParams.set("customerExternalId", kindeUser.id);
  url.searchParams.set("customerEmail", kindeUser.email);
  if (kindeUser.given_name || kindeUser.family_name) {
    url.searchParams.set(
      "customerName",
      [kindeUser.given_name, kindeUser.family_name].filter(Boolean).join(" ")
    );
  }
  url.searchParams.delete("customerId");
  url.searchParams.delete("plan");

  return checkoutHandler(new NextRequest(url, req));
}
