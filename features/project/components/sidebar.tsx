"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { LayoutGrid, Crown, Settings, LogOut, User, Menu, X, Mail } from "lucide-react";

// Support inbox, surfaced as a Contact link above the user footer. mailto so it
// needs no backend form; matches the CONTACT_EMAIL used in the landing navbar.
const CONTACT_EMAIL = "abubakar16350@gmail.com";
import { LogoutLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { useCredits } from "@/features/credits/api/use-credits";
import { useUser } from "@/features/user/api/use-user";

const PLAN_LABEL: Record<string, string> = {
  FREE: "Free",
  PRO: "Pro",
  ULTIMATE: "Ultimate",
};

export default function Sidebar() {
  const pathname = usePathname();
  const { plan } = useCredits();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Fetch user data from DB (shared query — dedupes with settings page)
  const { data: dbUser } = useUser();

  const displayName = dbUser?.name || "User";
  const email = dbUser?.email ?? "";
  
  // Safely calculate initials: first letter of first + last name, fallback to first letter of email
  const initials = displayName !== "User"
    ? displayName.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()
    : email?.[0]?.toUpperCase() ?? "U";

  const NAV_MAIN = [
    { href: "/dashboard/projects", label: "Projects", icon: LayoutGrid },
    {
      href: "/dashboard/upgrade",
      label: plan !== "FREE" ? "Usage & Billing" : "Upgrade Plan",
      icon: Crown,
    },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
  ];

  return (
    <>
      {/* ── Mobile top bar ── */}
      <div className="md:hidden flex items-center justify-between px-4 h-14 bg-[#020202] border-b border-[#2A2A2A] shrink-0">
        <div className="flex items-center gap-2.5 font-semibold text-[15px] tracking-[-0.01em]">
          <div className="w-6 h-6 bg-[#FFB800] rounded-md grid place-items-center font-mono font-bold text-[13px] text-[#0A0A0A]">
            L
          </div>
          <span className="text-[#FAFAFA]">Lateron<span className="text-[#FFB800]"> . </span>AI</span>
        </div>
        <button
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
          className="p-2 -mr-2 rounded-md text-[#A8A8A8] hover:text-[#FAFAFA] hover:bg-[rgba(255,255,255,0.05)] transition-colors bg-transparent border-none cursor-pointer"
        >
          <Menu className="size-5" />
        </button>
      </div>

      {/* ── Mobile overlay ── */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "bg-[#020202] border-r border-[#2A2A2A] flex flex-col",
          // Desktop: static column. Mobile: fixed off-canvas drawer.
          "w-56 shrink-0",
          "max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-50 max-md:w-64 max-md:h-full",
          "max-md:transition-transform max-md:duration-300 max-md:ease-out",
          mobileOpen ? "max-md:translate-x-0" : "max-md:-translate-x-full"
        )}
      >
      {/* Logo */}
      <div className="px-5 pt-6 pb-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5 font-semibold text-[15px] tracking-[-0.01em]">
          <div className="w-6 h-6 bg-[#FFB800] rounded-md grid place-items-center font-mono font-bold text-[13px] text-[#0A0A0A]">
            L
          </div>
          <span className="text-[#FAFAFA]">Lateron<span className="text-[#FFB800]"> . </span>AI</span>
        </div>
        <button
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
          className="md:hidden p-1.5 -mr-1.5 rounded-md text-[#A8A8A8] hover:text-[#FAFAFA] hover:bg-[rgba(255,255,255,0.05)] transition-colors bg-transparent border-none cursor-pointer"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="mx-4 h-px bg-[#2A2A2A]" />

      {/* Nav */}
      <nav className="flex-1 px-3 pt-5 space-y-1">
        <p className="text-[10px] font-mono text-[#5C5C5C] uppercase tracking-[0.12em] px-3 mb-3">
          // workspace
        </p>
        {NAV_MAIN.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-all relative group",
                active
                  ? "bg-[rgba(255,184,0,0.06)] text-[#FAFAFA]"
                  : "text-[#A8A8A8] hover:text-[#FAFAFA] hover:bg-[rgba(255,255,255,0.03)]"
              )}
            >
              {active && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 bg-[#FFB800] rounded-r-sm" />
              )}
              <Icon
                className={cn(
                  "size-[14px] shrink-0 transition-colors",
                  active ? "text-[#FFB800]" : "text-[#5C5C5C] group-hover:text-[#A8A8A8]"
                )}
              />
              <span>{label}</span>
            </Link>
          );
        })}

        <a
          href={`mailto:${CONTACT_EMAIL}`}
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-all relative group text-[#A8A8A8] hover:text-[#FAFAFA] hover:bg-[rgba(255,255,255,0.03)]"
        >
          <Mail className="size-[14px] shrink-0 text-[#5C5C5C] group-hover:text-[#A8A8A8] transition-colors" />
          <span>Contact</span>
        </a>
      </nav>

      <div className="mx-4 h-px bg-[#2A2A2A]" />

      {/* User footer */}
      <div className="p-3">
        <LogoutLink>
          <div className="flex items-center gap-3 px-3 py-3 rounded-xl bg-[#0A0A0A] border border-[#2A2A2A] hover:border-[#3A3A3A] hover:bg-[#111111] transition-all group cursor-pointer">
            {/* Avatar */}
            <div className="h-8 w-8 rounded-lg bg-[rgba(255,184,0,0.12)] border border-[rgba(255,184,0,0.2)] flex items-center justify-center shrink-0 text-[11px] font-bold text-[#FFB800] font-mono">
              {initials}
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-medium text-[#FAFAFA] truncate leading-tight">
                {displayName}
              </p>
              <p className={cn(
                "text-[9px] font-mono tracking-[0.1em] truncate mt-0.5 uppercase font-semibold",
                plan === "FREE" ? "text-[#5C5C5C]" : "text-[#FFB800]"
              )}>
                {PLAN_LABEL[plan] ?? "Free"}
              </p>
            </div>

            <LogOut className="size-3.5 text-[#5C5C5C] group-hover:text-red-400 transition-colors shrink-0" />
          </div>
        </LogoutLink>
      </div>
      </aside>
    </>
  );
}