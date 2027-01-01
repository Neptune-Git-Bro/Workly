import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { AuthForm } from "@/components/auth-form";
import "../auth.css";

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" description="Sign in to continue building your professional journey.">
      <AuthForm mode="login" />
      <p className="auth-switch">New to WORKLY? <Link href="/signup">Create an account</Link></p>
    </AuthShell>
  );
}
