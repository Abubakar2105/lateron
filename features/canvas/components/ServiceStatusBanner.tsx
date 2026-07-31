"use client";

import { memo } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Wrench } from "lucide-react";

const ServiceStatusBanner = memo(function ServiceStatusBanner({ isFreePlan }: { isFreePlan: boolean }) {
  const router = useRouter();

  return (
    <div className="mx-4 mt-3 flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
      <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded bg-amber-500/10">
        <Wrench className="size-3.5 text-amber-500" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold text-amber-400">
          {isFreePlan ? "Heavy traffic right now" : "Temporary server maintenance"}
        </p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-[#71717A]">
          {isFreePlan
            ? "Your request could not be started. Upgrade for priority access when traffic is high."
            : "Design generation is temporarily unavailable while we restore service. Please try again shortly."}
        </p>
        {isFreePlan && (
          <button
            type="button"
            onClick={() => router.push("/dashboard/upgrade")}
            className="mt-2 inline-flex items-center gap-1 rounded border border-amber-500/20 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-400 transition-colors hover:bg-amber-500/20"
          >
            Upgrade for priority access
            <ArrowRight className="size-3" />
          </button>
        )}
      </div>
    </div>
  );
});

export default ServiceStatusBanner;
