import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { AuthForm } from "@/components/auth-form";
import "../auth.css";

export default function SignupPage() {
  return (
    <AuthShell title="Create your account" description="Join a global community built around work, talent and opportunity.">
      <AuthForm mode="signup" />
      <p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p>
    </AuthShell>
  );
}
