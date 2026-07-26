import { auth } from "@clerk/nextjs/server";
import Sidebar from "@/features/project/components/sidebar";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Resource-level auth enforcement (replaces middleware path-gating). Unauth'd
  // document requests are redirected to sign-in. The dashboard pages and the
  // APIs they call additionally resolve the DB user via getDbUserId, so data
  // access stays guarded even though layouts don't always re-render per page.
  await auth.protect();

  return (
    <div className="h-screen w-full flex flex-col md:flex-row bg-[#09090B] text-zinc-300 overflow-hidden">
      <Sidebar />
      <main
        className="flex-1 min-h-0 md:h-full overflow-y-auto"
        style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(255,255,255,0.04) transparent" }}
      >
        {children}
      </main>
    </div>
  );
}