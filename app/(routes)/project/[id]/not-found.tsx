import Link from "next/link";
import { AlertCircle } from "lucide-react";

/**
 * app/(routes)/project/[id]/not-found.tsx
 *
 * Rendered when the project page's server component calls notFound() — the
 * project doesn't exist, isn't the viewer's, or the id is malformed. Preserves
 * the styled "Project Not Found" card the old client page showed inline.
 * Server Component — no client JS needed.
 */

export default function ProjectNotFound() {
  return (
    <div className="h-screen w-full flex flex-col items-center justify-center bg-[#020202] text-[#FAFAFA] font-sans antialiased p-6">
      <div className="bg-[#000000] border border-[#2A2A2A] rounded-2xl p-8 max-w-sm w-full text-center space-y-4">
        <div className="mx-auto size-10 bg-red-500/10 border border-red-500/20 rounded-xl grid place-items-center">
          <AlertCircle className="size-5 text-red-400" />
        </div>
        <div>
          <h3 className="text-[15px] font-medium text-[#FAFAFA] tracking-[-0.01em]">Project Not Found</h3>
          <p className="text-[13px] text-[#A8A8A8] mt-2 leading-[1.5]">
            The project you are trying to access could not be located or has been deleted.
          </p>
        </div>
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
