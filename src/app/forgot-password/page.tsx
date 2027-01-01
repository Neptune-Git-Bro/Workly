import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { ForgotPasswordForm } from "@/components/forgot-password-form";
import "../auth.css";

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Reset your password" description="We'll help you securely regain access to your WORKLY account.">
      <ForgotPasswordForm />
      <p className="auth-switch"><Link href="/login">Back to sign in</Link></p>
    </AuthShell>
  );
}
