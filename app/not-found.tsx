import Link from "next/link";

/**
 * app/not-found.tsx
 *
 * Root 404 for unmatched routes. Server Component — no client JS needed.
 */

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#020202] text-[#FAFAFA] font-sans antialiased p-6">
      <div className="text-center max-w-sm space-y-4">
        <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#5C5C5C]">
          [ <span className="text-[#FFB800]">404</span> / NOT_FOUND ]
        </div>
        <h1 className="text-lg font-medium tracking-[-0.01em]">Page not found</h1>
        <p className="text-[13px] text-[#A8A8A8] leading-[1.5]">
          The page you&apos;re looking for doesn&apos;t exist or has moved.
        </p>
        <Link
          href="/dashboard/projects"
          className="inline-block text-[13px] font-semibold px-5 py-[9px] rounded-full bg-[#FFB800] text-[#0A0A0A]"
        >
          Back to projects
        </Link>
      </div>
    </div>
  );
}
