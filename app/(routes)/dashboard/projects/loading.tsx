import { SkeletonGrid } from "@/features/project/components/skeleton-cards";

// Shown instantly on navigation into the projects route while the client
// query resolves, so the route transition isn't a blank screen. Mirrors the
// in-page loading state (SkeletonGrid) for a seamless swap.
export default function Loading() {
  return (
    <div className="min-h-screen bg-[#020202] text-[#FAFAFA] font-sans antialiased p-6 sm:p-12">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="h-16" />
        <SkeletonGrid count={6} />
      </div>
    </div>
  );
}
