import type { ReactNode } from "react";

export default function LandingHeroMotion({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full flex-col items-center text-center">
      {children}
    </div>
  );
}

export function HeroItem({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={className}>{children}</div>;
}
