import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import Landing from "./_common/landing";
import { isSignupPromotionActive } from "@/features/credits/lib/signup-promotion";

// Server component: middleware leaves "/" public (so it can't redirect authed
// users away — the callback is skipped for public paths), so the logged-in →
// dashboard bounce lives here instead. Clerk auth is available in this server
// component.
export default async function Home() {
  const { userId } = await auth();
  if (userId) {
    redirect("/dashboard/projects");
  }

  return (
    <div>
      <Landing showSignupPromotion={isSignupPromotionActive()} />
    </div>
  );
}
