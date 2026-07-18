import { redirect } from "next/navigation";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import Landing from "./_common/landing";

// Server component: middleware leaves "/" public (so it can't redirect authed
// users away — the callback is skipped for public paths), so the logged-in →
// dashboard bounce lives here instead. getKindeServerSession is allowed in a
// server component (unlike middleware, where it triggers the navigation-API guard).
export default async function Home() {
  const { isAuthenticated } = getKindeServerSession();
  if (await isAuthenticated()) {
    redirect("/dashboard/projects");
  }

  return (
    <div>
      <Landing />
    </div>
  );
}
