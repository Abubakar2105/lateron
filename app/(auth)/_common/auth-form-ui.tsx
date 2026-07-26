"use client";

/**
 * app/(auth)/_common/auth-form-ui.tsx
 *
 * Presentational building blocks shared by the headless sign-in and sign-up
 * forms. These replace Clerk's prebuilt <SignIn/> / <SignUp/> widgets (which
 * load a UI bundle from Clerk's CDN at runtime — see loadClerkUIScript). By
 * driving the flow through the useSignIn/useSignUp hooks and rendering our own
 * markup, no CDN script is ever fetched.
 *
 * Styling mirrors lib/clerk-appearance.ts so the custom forms read identically
 * to the old widget: amber primary, dark inputs, hairline borders.
 */

import { cn } from "@/lib/utils";

export function AuthField({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-medium text-[#A8A8A8]">
        {label}
      </label>
      {children}
      {error ? <p className="text-[12px] text-[#F87171]">{error}</p> : null}
    </div>
  );
}

export function AuthInput({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full rounded-[10px] border border-[#2A2A2A] bg-[#0A0A0A] px-3.5 py-2.5 text-[14px] text-[#FAFAFA]",
        "outline-none transition-colors placeholder:text-[#5C5C5C]",
        "focus:border-[#FFB800] disabled:opacity-60",
        className
      )}
      {...props}
    />
  );
}

export function AuthSubmit({
  loading,
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
  return (
    <button
      className={cn(
        "inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-[#FFB800] px-4 py-2.5",
        "text-[14px] font-semibold text-[#0A0A0A] transition-all",
        "hover:bg-[#FFB800]/90 disabled:cursor-not-allowed disabled:opacity-60",
        "shadow-[0_4px_16px_-4px_rgba(255,184,0,0.35)]",
        className
      )}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? (
        <svg
          className="animate-spin"
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        >
          <path d="M21 12a9 9 0 1 1-6.219-8.56" />
        </svg>
      ) : null}
      {children}
    </button>
  );
}

/** Google OAuth button. Renders the multicolor "G" and triggers the passed handler. */
export function GoogleButton({
  onClick,
  disabled,
  loading,
  label = "Continue with Google",
}: {
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading}
      className="inline-flex w-full items-center justify-center gap-2.5 rounded-[10px] border border-[#2A2A2A] bg-[#0A0A0A] px-4 py-2.5 text-[14px] font-medium text-[#FAFAFA] transition-colors hover:border-[#3A3A3A] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? (
        <>
          <svg
            className="animate-spin"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            aria-hidden
          >
            <path d="M21 12a9 9 0 1 1-6.219-8.56" />
          </svg>
          Redirecting to Google…
        </>
      ) : (
        <>
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          {label}
        </>
      )}
    </button>
  );
}

/** "or" divider between OAuth and the email/password form. */
export function AuthDivider() {
  return (
    <div className="flex items-center gap-3">
      <span className="h-px flex-1 bg-[#2A2A2A]" />
      <span className="text-[11px] uppercase tracking-[0.12em] text-[#5C5C5C]">or</span>
      <span className="h-px flex-1 bg-[#2A2A2A]" />
    </div>
  );
}

/** Global (non-field) error banner. */
export function AuthError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div className="rounded-[10px] border border-[#F87171]/30 bg-[#F87171]/10 px-3.5 py-2.5 text-[13px] text-[#F87171]">
      {message}
    </div>
  );
}
