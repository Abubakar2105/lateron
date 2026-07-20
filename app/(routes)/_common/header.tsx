"use client";

import { cn } from "@/lib/utils";
import { ArrowLeftIcon, LayoutDashboard, LogOut, Mail, Menu, X } from "lucide-react";

// Support inbox surfaced in the navbar (and dashboard sidebar) as a Contact
// button. Kept as a mailto so it works without a backend form or extra route.
const CONTACT_EMAIL = "abubakar16350@gmail.com";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { LoginLink, RegisterLink, LogoutLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { trackEvent } from "@/lib/umami";

const Header = ({
  projectName,
  isAuthenticated: isAuthenticatedProp,
}: {
  projectName?: string;
  // Auth is known server-side at both call sites (the landing route redirects
  // authed users away; the project route is behind auth), so it's passed in as
  // a prop. That skips the client Kinde round-trip and its skeleton flash on
  // first paint (App M1). The client hook stays as a fallback for any caller
  // that doesn't pass it.
  isAuthenticated?: boolean;
}) => {
  const router = useRouter();
  const client = useKindeBrowserClient();
  const authKnown = isAuthenticatedProp !== undefined;
  const isAuthenticated = authKnown ? isAuthenticatedProp : client.isAuthenticated;
  // When auth is supplied by the server, there's nothing to wait for.
  const isLoading = authKnown ? false : client.isLoading;
  const isProjectPage = !!projectName;
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav
      className={cn(
        "sticky z-50 flex items-center justify-between",
        isProjectPage
          ? // Project pages sit on a solid black page and scroll content under
            // the bar, so keep a full-width blurred backdrop + hairline divider.
            "top-0 px-6 md:px-12 py-5.5 border-b border-[#2A2A2A] bg-[rgba(10,10,10,0.6)] backdrop-blur-md"
          : // Landing: a floating frosted-glass pill detached from the edges.
            // A solid-enough dark translucent surface + heavy blur gives the
            // gray links a consistent backdrop so they stay crisp over the
            // bright hero photo, instead of washing out against it.
            "top-4 mx-4 md:mx-auto md:max-w-[1080px] px-5 md:px-7 py-3.5 rounded-full border border-white/10 bg-[rgba(10,10,10,0.55)] backdrop-blur-xl shadow-[0_8px_32px_-12px_rgba(0,0,0,0.6)]"
      )}
    >


      {/* ── Left: Logo & Back Button ── */}
      <div className="flex items-center gap-2.5 font-semibold text-[15px] tracking-[-0.01em]">
        {isProjectPage && (
          <button
            onClick={() => router.back()}
            className="mr-2 p-1.5 rounded-md text-[#A8A8A8] hover:text-[#FAFAFA] hover:bg-[rgba(255,255,255,0.05)] transition-colors cursor-pointer bg-transparent border-none"
          >
            <ArrowLeftIcon className="size-4" />
          </button>
        )}
        <div className="w-6 h-6 bg-[#FFB800] rounded-md grid place-items-center font-mono font-bold text-[13px] text-[#0A0A0A]">
          L
        </div>
        <span>Lateron<span className="text-[#FFB800]"> . </span>AI</span>
      </div>
      
      {/* ── Center: Nav Links (landing only — these anchors don't exist on project pages) ── */}
      {!isProjectPage && (
      <div className="hidden md:flex items-center gap-9 text-[13px] text-[#A8A8A8]">
        {[
          { label: 'Home', href: '/' },
          { label: 'Gallery', href: '#gallery' },
          { label: 'Pricing', href: '#pricing' },
        ].map((item) => (
          <a
            key={item.label}
            href={item.href}
            // Which nav links draw interest — "Pricing" clicks are an intent
            // signal worth separating from Home/Gallery.
            onClick={() => trackEvent("nav-link-click", { label: item.label })}
            className="relative transition-colors hover:text-[#FAFAFA] bg-transparent border-none cursor-pointer font-sans p-0"
          >
            {item.label}
          </a>
        ))}
      </div>
      )}

      {/* ── Right: Auth States (desktop) ── */}
      <div className="hidden md:flex items-center gap-3">
        {!isProjectPage && (
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            onClick={() => trackEvent("contact-click", { location: "navbar" })}
            className="font-sans text-[13px] font-medium px-4 py-[9px] rounded-full border-none cursor-pointer transition-colors bg-transparent text-[#A8A8A8] hover:text-[#FAFAFA] flex items-center gap-1.5"
          >
            <Mail className="size-3.5" />
            Contact
          </a>
        )}
        {isLoading ? (
          <div className="flex items-center gap-3">
            <div className="h-[37px] w-[80px] rounded-full bg-zinc-800 animate-pulse" />
            <div className="h-[37px] w-[130px] rounded-full bg-zinc-800 animate-pulse" />
          </div>
        ) : isAuthenticated ? (
          <>
            {!isProjectPage && (
              <button
                onClick={() => router.push("/dashboard")}
                className="font-sans text-[13px] font-medium px-4 py-[9px] rounded-full border-none cursor-pointer transition-colors bg-transparent text-[#A8A8A8] hover:text-[#FAFAFA] flex items-center gap-1.5"
              >
                <LayoutDashboard className="size-3.5" />
                Dashboard
              </button>
            )}

            <LogoutLink>
              <button  className="font-sans text-[13px] font-medium px-4 py-[9px] rounded-full border-none cursor-pointer transition-colors bg-transparent text-[#A8A8A8] hover:text-red-400 flex items-center gap-1.5">
                <LogOut className="size-3.5" />
                Log out
              </button>
            </LogoutLink>
          </>
        ) : (
          <>
            <LoginLink>
              <button data-umami-event="signin-click" className="font-sans text-[13px] font-medium px-4 py-[9px] rounded-full border-none cursor-pointer transition-colors bg-transparent text-[#A8A8A8] hover:text-[#FAFAFA]">
                Sign in
              </button>
            </LoginLink>

            <RegisterLink>
              <button data-umami-event="signup-click" className="font-sans text-[13px] font-semibold px-4 py-[9px] rounded-full border-none cursor-pointer transition-all hover:-translate-y-0.5 bg-[#FFB800] text-[#0A0A0A] flex items-center gap-1.5">
                Start designing
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </button>
            </RegisterLink>
          </>
        )}
      </div>

      {/* ── Mobile: Hamburger toggle ── */}
      <button
        onClick={() => {
          setMobileOpen((v) => {
            // Fire only on open, not on close — measures mobile menu engagement.
            if (!v) trackEvent("mobile-menu-open");
            return !v;
          });
        }}
        aria-label={mobileOpen ? "Close menu" : "Open menu"}
        aria-expanded={mobileOpen}
        className="md:hidden p-2 -mr-2 rounded-md text-[#A8A8A8] hover:text-[#FAFAFA] hover:bg-[rgba(255,255,255,0.05)] transition-colors bg-transparent border-none cursor-pointer"
      >
        {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>

      {/* ── Mobile: Dropdown panel ── */}
      {mobileOpen && (
        <div
          className={cn(
            "md:hidden absolute top-full left-0 right-0 flex flex-col gap-1",
            isProjectPage
              ? // Full-width bar: panel spans edge-to-edge with a hairline base.
                "border-b border-[#2A2A2A] bg-[rgba(10,10,10,0.95)] backdrop-blur-md px-6 py-5"
              : // Floating pill: a matching rounded frosted card dropped just
                // below the pill, so the two read as one detached component
                // rather than a rectangle bolted under a rounded bar.
                "mt-2 rounded-2xl border border-white/10 bg-[rgba(10,10,10,0.92)] backdrop-blur-xl shadow-[0_8px_32px_-12px_rgba(0,0,0,0.6)] px-5 py-4"
          )}
        >

          {!isProjectPage &&
            [
              { label: "Home", href: "/" },
              { label: "Gallery", href: "#gallery" },
              { label: "Pricing", href: "#pricing" },
            ].map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => {
                  trackEvent("nav-link-click", { label: item.label, mobile: true });
                  setMobileOpen(false);
                }}
                className="py-2.5 text-[15px] text-[#A8A8A8] hover:text-[#FAFAFA] transition-colors border-none bg-transparent"
              >
                {item.label}
              </a>
            ))}

          {!isProjectPage && (
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              onClick={() => {
                trackEvent("contact-click", { location: "navbar", mobile: true });
                setMobileOpen(false);
              }}
              className="flex items-center gap-2 py-2.5 text-[15px] text-[#A8A8A8] hover:text-[#FAFAFA] transition-colors border-none bg-transparent"
            >
              <Mail className="size-4" />
              Contact
            </a>
          )}

          <div className="h-px bg-[#2A2A2A] my-3" />

          {isLoading ? (
            <div className="flex flex-col gap-2">
              <div className="h-[42px] w-full rounded-full bg-zinc-800 animate-pulse" />
              <div className="h-[42px] w-full rounded-full bg-zinc-800 animate-pulse" />
            </div>
          ) : isAuthenticated ? (
            <>
              {!isProjectPage && (
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    router.push("/dashboard");
                  }}
                  className="w-full font-sans text-[14px] font-medium px-4 py-3 rounded-full border border-[#2A2A2A] cursor-pointer transition-colors bg-transparent text-[#FAFAFA] flex items-center justify-center gap-2"
                >
                  <LayoutDashboard className="size-4" />
                  Dashboard
                </button>
              )}

              <LogoutLink className="w-full">
                <button className="w-full font-sans text-[14px] font-medium px-4 py-3 rounded-full border border-[#2A2A2A] cursor-pointer transition-colors bg-transparent text-[#A8A8A8] hover:text-red-400 flex items-center justify-center gap-2">
                  <LogOut className="size-4" />
                  Log out
                </button>
              </LogoutLink>
            </>
          ) : (
            <>
              <LoginLink className="w-full">
                <button data-umami-event="mobile-signin-click" className="w-full font-sans text-[14px] font-medium px-4 py-3 rounded-full border border-[#2A2A2A] cursor-pointer transition-colors bg-transparent text-[#FAFAFA]">
                  Sign in
                </button>
              </LoginLink>

              <RegisterLink className="w-full">
                <button data-umami-event="mobile-signup-click" className="w-full font-sans text-[14px] font-semibold px-4 py-3 rounded-full border-none cursor-pointer transition-all bg-[#FFB800] text-[#0A0A0A] flex items-center justify-center gap-2">
                  Start designing
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                </button>
              </RegisterLink>
            </>
          )}
        </div>
      )}
    </nav>
  );
};

export default Header;