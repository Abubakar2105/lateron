"use client";

/**
 * app/(auth)/_common/sign-up-form.tsx
 *
 * Headless sign-up form built on Clerk's useSignUp() hook (legacy API). Replaces
 * the prebuilt <SignUp/> widget so no @clerk/ui CDN bundle is loaded.
 *
 * Flow (matches the instance config: email + password, email code verification,
 * Google OAuth):
 *   1. Collect email + password → signUp.create()
 *   2. prepareEmailAddressVerification({ strategy: "email_code" })
 *   3. User enters the emailed code → attemptEmailAddressVerification()
 *   4. On "complete", setActive() and redirect.
 *
 * Bot protection: Clerk may attach a Smart CAPTCHA challenge to signUp.create().
 * It renders into the #clerk-captcha element below; without that node the
 * challenge can fail invisibly, so it's always present in the DOM.
 */

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
// Use the stable legacy API (isLoaded / signUp.create / setActive), exported
// from the /legacy subpath. The default useSignUp is the new "future" signal API.
import { useSignUp } from "@clerk/nextjs/legacy";
import { trackEvent } from "@/lib/umami";
import {
  AuthField,
  AuthInput,
  AuthSubmit,
  GoogleButton,
  AuthDivider,
  AuthError,
} from "./auth-form-ui";
import { globalClerkError, fieldClerkErrors } from "./clerk-errors";

const AFTER_SIGN_UP = "/dashboard/projects";

export default function SignUpForm() {
  const { isLoaded, signUp, setActive } = useSignUp();
  const router = useRouter();

  const [verifying, setVerifying] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const resetErrors = () => {
    setFormError(null);
    setFieldErrors({});
  };

  // ── Google OAuth ──
  const handleGoogle = async () => {
    if (!isLoaded || !signUp) return;
    resetErrors();
    setGoogleLoading(true);
    trackEvent("auth-social-click", { page: "sign-up", provider: "google" });
    try {
      await signUp.authenticateWithRedirect({
        strategy: "oauth_google",
        redirectUrl: "/sso-callback",
        redirectUrlComplete: AFTER_SIGN_UP,
      });
      // On success the browser navigates away; the spinner persists until then.
    } catch (err) {
      // Redirect never started — restore the button so the user can retry.
      setGoogleLoading(false);
      setFormError(globalClerkError(err));
    }
  };

  // ── Step 1: create the sign-up and send the email code ──
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded || !signUp) return;
    resetErrors();
    setSubmitting(true);
    trackEvent("auth-submit-click", { page: "sign-up" });
    try {
      await signUp.create({ emailAddress: email, password });
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      setVerifying(true);
    } catch (err) {
      setFieldErrors(fieldClerkErrors(err));
      setFormError(globalClerkError(err));
    } finally {
      setSubmitting(false);
    }
  };

  // ── Step 2: verify the emailed code ──
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded || !signUp) return;
    resetErrors();
    setSubmitting(true);
    try {
      const res = await signUp.attemptEmailAddressVerification({ code });
      if (res.status === "complete") {
        await setActive({ session: res.createdSessionId });
        trackEvent("auth-signup-success");
        router.push(AFTER_SIGN_UP);
      } else {
        setFormError("Verification didn't complete. Try again.");
      }
    } catch (err) {
      setFieldErrors(fieldClerkErrors(err));
      setFormError(globalClerkError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center py-10">
        <svg className="animate-spin text-[#FFB800]" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <path d="M21 12a9 9 0 1 1-6.219-8.56" />
        </svg>
      </div>
    );
  }

  // ── Verify view ──
  if (verifying) {
    return (
      <form onSubmit={handleVerify} className="space-y-4">
        <p className="text-[13px] text-[#A8A8A8]">
          We emailed a verification code to{" "}
          <span className="text-[#FAFAFA]">{email}</span>.
        </p>
        <AuthError message={formError} />
        <AuthField id="code" label="Verification code" error={fieldErrors.code}>
          <AuthInput
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="123456"
            required
          />
        </AuthField>
        <AuthSubmit type="submit" loading={submitting}>
          Verify &amp; continue
        </AuthSubmit>
        <button
          type="button"
          onClick={() => { setVerifying(false); setCode(""); resetErrors(); }}
          className="w-full text-center text-[13px] text-[#A8A8A8] hover:text-[#FAFAFA]"
        >
          Back
        </button>
      </form>
    );
  }

  // ── Default: Google + email/password ──
  return (
    <div className="space-y-5">
      <GoogleButton onClick={handleGoogle} loading={googleLoading} disabled={submitting} label="Sign up with Google" />
      <AuthDivider />
      <form onSubmit={handleCreate} className="space-y-4">
        <AuthError message={formError} />
        <AuthField id="email" label="Email" error={fieldErrors.email_address}>
          <AuthInput
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            disabled={googleLoading}
            required
          />
        </AuthField>
        <AuthField id="password" label="Password" error={fieldErrors.password}>
          <AuthInput
            id="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            disabled={googleLoading}
            required
          />
        </AuthField>
        {/* Clerk Smart CAPTCHA renders here when bot protection is enabled. */}
        <div id="clerk-captcha" />
        <AuthSubmit type="submit" loading={submitting} disabled={googleLoading}>
          Create account
        </AuthSubmit>
      </form>
      <p className="text-center text-[13px] text-[#A8A8A8]">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-semibold text-[#FFB800] hover:text-[#FFB800]/80">
          Sign in
        </Link>
      </p>
    </div>
  );
}
