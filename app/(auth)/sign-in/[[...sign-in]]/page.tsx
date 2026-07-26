import type { Metadata } from "next";
import AuthShell from "../../_common/auth-shell";
import AuthTracking from "../../_common/auth-tracking";
import SignInForm from "../../_common/sign-in-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Lateron to turn prompts into high-fidelity UI mockups.",
  robots: { index: false, follow: false },
};

export default function SignInPage() {
  return (
    <AuthShell
      eyebrow="// welcome back"
      headlineTop="Pick up where you"
      headlineAccent="left off."
      subcopy="Sign in to open your projects, continue refining designs, and export the mockups you've been shipping."
    >
      <AuthTracking page="sign-in">
        <SignInForm />
      </AuthTracking>
    </AuthShell>
  );
}
