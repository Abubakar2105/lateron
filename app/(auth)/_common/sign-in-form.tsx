"use client";

/**
 * app/(auth)/_common/sign-in-form.tsx
 *
 * Headless sign-in form built on Clerk's useSignIn() hook (legacy API). Replaces
 * the prebuilt <SignIn/> widget so no @clerk/ui CDN bundle is loaded.
 *
 * Supported strategies (match the instance config):
 *   - Google OAuth (redirect via /sso-callback)
 *   - Email + password
 *   - Forgot password → email reset code → new password
 *
 * The email-code path is offered as a passwordless fallback ("Email me a code").
 *
 * Redirect targets mirror the old widget: fallbackRedirectUrl "/dashboard/projects".
 */

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
// The default useSignIn (from @clerk/nextjs) is the new "future" signal API.
// We use the stable legacy API (isLoaded / signIn.create / setActive), exported
// from the /legacy subpath.
import { useSignIn } from "@clerk/nextjs/legacy";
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

const AFTER_SIGN_IN = "/dashboard/projects";

type View = "start" | "code" | "forgot" | "reset";

export default function SignInForm() {
  const { isLoaded, signIn, setActive } = useSignIn();
  const router = useRouter();

  const [view, setView] = useState<View>("start");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const resetErrors = () => {
    setFormError(null);
    setFieldErrors({});
  };

  const finalize = async (createdSessionId: string | null) => {
    if (!setActive || !createdSessionId) return;
    await setActive({ session: createdSessionId });
    trackEvent("auth-signin-success");
    router.push(AFTER_SIGN_IN);
  };

  // ── Google OAuth ──
  const handleGoogle = async () => {
    if (!isLoaded || !signIn) return;
    resetErrors();
    setGoogleLoading(true);
    trackEvent("auth-social-click", { page: "sign-in", provider: "google" });
    try {
      await signIn.authenticateWithRedirect({
        strategy: "oauth_google",
        redirectUrl: "/sso-callback",
        redirectUrlComplete: AFTER_SIGN_IN,
      });
      // On success the browser navigates away, so this line is effectively
      // unreachable; the spinner stays up until the redirect happens.
    } catch (err) {
      // Redirect never started (e.g. config/network error) — restore the button.
      setGoogleLoading(false);
      setFormError(globalClerkError(err));
    }
  };

  // ── Email + password ──
  const handlePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded || !signIn) return;
    resetErrors();
    setSubmitting(true);
    trackEvent("auth-submit-click", { page: "sign-in" });
    try {
      const res = await signIn.create({
        identifier: email,
        strategy: "password",
        password,
      });
      if (res.status === "complete") {
        await finalize(res.createdSessionId);
      } else {
        // e.g. needs_second_factor — not enabled on this instance, but guard anyway.
        setFormError("Additional verification is required to sign in.");
      }
    } catch (err) {
      setFieldErrors(fieldClerkErrors(err));
      setFormError(globalClerkError(err));
    } finally {
      setSubmitting(false);
    }
  };

  // ── Passwordless: send email code ──
  const handleSendEmailCode = async () => {
    if (!isLoaded || !signIn) return;
    resetErrors();
    setSubmitting(true);
    try {
      const res = await signIn.create({ identifier: email, strategy: "email_code" });
      const factor = res.supportedFirstFactors?.find(
        (f) => f.strategy === "email_code"
      );
      if (factor && "emailAddressId" in factor) {
        await signIn.prepareFirstFactor({
          strategy: "email_code",
          emailAddressId: factor.emailAddressId,
        });
        setView("code");
      } else {
        setFormError("Email code sign-in isn't available for this account.");
      }
    } catch (err) {
      setFormError(globalClerkError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyEmailCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded || !signIn) return;
    resetErrors();
    setSubmitting(true);
    try {
      const res = await signIn.attemptFirstFactor({ strategy: "email_code", code });
      if (res.status === "complete") {
        await finalize(res.createdSessionId);
      } else {
        setFormError("That code didn't complete sign-in. Try again.");
      }
    } catch (err) {
      setFieldErrors(fieldClerkErrors(err));
      setFormError(globalClerkError(err));
    } finally {
      setSubmitting(false);
    }
  };

  // ── Forgot password: send reset code ──
  const handleSendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded || !signIn) return;
    resetErrors();
    setSubmitting(true);
    try {
      await signIn.create({
        identifier: email,
        strategy: "reset_password_email_code",
      });
      const factor = signIn.supportedFirstFactors?.find(
        (f) => f.strategy === "reset_password_email_code"
      );
      if (factor && "emailAddressId" in factor) {
        await signIn.prepareFirstFactor({
          strategy: "reset_password_email_code",
          emailAddressId: factor.emailAddressId,
        });
        setView("reset");
      } else {
        setFormError("Password reset isn't available for this account.");
      }
    } catch (err) {
      setFieldErrors(fieldClerkErrors(err));
      setFormError(globalClerkError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded || !signIn) return;
    resetErrors();
    setSubmitting(true);
    try {
      const res = await signIn.attemptFirstFactor({
        strategy: "reset_password_email_code",
        code,
        password: newPassword,
      });
      if (res.status === "complete") {
        await finalize(res.createdSessionId);
      } else {
        setFormError("Couldn't reset the password. Try again.");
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

  // ── Enter email code view ──
  if (view === "code") {
    return (
      <form onSubmit={handleVerifyEmailCode} className="space-y-4">
        <p className="text-[13px] text-[#A8A8A8]">
          We emailed a code to <span className="text-[#FAFAFA]">{email}</span>.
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
          Verify &amp; sign in
        </AuthSubmit>
        <button
          type="button"
          onClick={() => { setView("start"); setCode(""); resetErrors(); }}
          className="w-full text-center text-[13px] text-[#A8A8A8] hover:text-[#FAFAFA]"
        >
          Back
        </button>
      </form>
    );
  }

  // ── Forgot password: request code view ──
  if (view === "forgot") {
    return (
      <form onSubmit={handleSendReset} className="space-y-4">
        <p className="text-[13px] text-[#A8A8A8]">
          Enter your email and we&apos;ll send a reset code.
        </p>
        <AuthError message={formError} />
        <AuthField id="email" label="Email" error={fieldErrors.identifier}>
          <AuthInput
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
        </AuthField>
        <AuthSubmit type="submit" loading={submitting}>
          Send reset code
        </AuthSubmit>
        <button
          type="button"
          onClick={() => { setView("start"); resetErrors(); }}
          className="w-full text-center text-[13px] text-[#A8A8A8] hover:text-[#FAFAFA]"
        >
          Back to sign in
        </button>
      </form>
    );
  }

  // ── Reset password: enter code + new password view ──
  if (view === "reset") {
    return (
      <form onSubmit={handleReset} className="space-y-4">
        <p className="text-[13px] text-[#A8A8A8]">
          Enter the code we emailed and choose a new password.
        </p>
        <AuthError message={formError} />
        <AuthField id="code" label="Reset code" error={fieldErrors.code}>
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
        <AuthField id="newPassword" label="New password" error={fieldErrors.password}>
          <AuthInput
            id="newPassword"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
        </AuthField>
        <AuthSubmit type="submit" loading={submitting}>
          Reset password &amp; sign in
        </AuthSubmit>
        <button
          type="button"
          onClick={() => { setView("start"); setCode(""); setNewPassword(""); resetErrors(); }}
          className="w-full text-center text-[13px] text-[#A8A8A8] hover:text-[#FAFAFA]"
        >
          Back to sign in
        </button>
      </form>
    );
  }

  // ── Default: Google + email/password ──
  return (
    <div className="space-y-5">
      <GoogleButton onClick={handleGoogle} loading={googleLoading} disabled={submitting} />
      <AuthDivider />
      <form onSubmit={handlePassword} className="space-y-4">
        <AuthError message={formError} />
        <AuthField id="email" label="Email" error={fieldErrors.identifier}>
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
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            disabled={googleLoading}
            required
          />
        </AuthField>
        <div className="flex items-center justify-between text-[12px]">
          <button
            type="button"
            onClick={handleSendEmailCode}
            disabled={googleLoading}
            className="text-[#A8A8A8] hover:text-[#FAFAFA] disabled:opacity-50"
          >
            Email me a code instead
          </button>
          <button
            type="button"
            onClick={() => { setView("forgot"); resetErrors(); }}
            disabled={googleLoading}
            className="text-[#FFB800] hover:text-[#FFB800]/80 disabled:opacity-50"
          >
            Forgot password?
          </button>
        </div>
        <AuthSubmit type="submit" loading={submitting} disabled={googleLoading}>
          Sign in
        </AuthSubmit>
      </form>
      <p className="text-center text-[13px] text-[#A8A8A8]">
        Don&apos;t have an account?{" "}
        <Link href="/sign-up" className="font-semibold text-[#FFB800] hover:text-[#FFB800]/80">
          Sign up
        </Link>
      </p>
    </div>
  );
}
