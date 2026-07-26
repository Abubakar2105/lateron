import type { Metadata } from "next";
import AuthShell from "../../_common/auth-shell";
import AuthTracking from "../../_common/auth-tracking";
import SignUpForm from "../../_common/sign-up-form";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Create a Lateron account and turn a sentence into a ready-to-share UI mockup.",
  robots: { index: false, follow: false },
};

export default function SignUpPage() {
  return (
    <AuthShell
      eyebrow="// create account"
      headlineTop="A sentence in. An interface"
      headlineAccent="out."
      subcopy="Create your free account and generate your first high-fidelity mockup in seconds — no design tools, no setup."
    >
      <AuthTracking page="sign-up">
        <SignUpForm />
      </AuthTracking>
    </AuthShell>
  );
}
