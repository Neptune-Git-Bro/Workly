import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import "../auth.css";

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" description="Sign in to continue building your professional journey.">
      <form className="auth-form" action="#" method="get">
        <div className="auth-field">
          <label htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
        </div>
        <div className="auth-field">
          <div className="auth-password-row"><label htmlFor="password">Password</label><Link href="/forgot-password">Forgot password?</Link></div>
          <input id="password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" required />
        </div>
        <button className="auth-submit" type="button" disabled title="Authentication is being connected">Sign in</button>
        <p className="auth-legal">Account sign in will be enabled when the secure authentication service is connected.</p>
      </form>
      <p className="auth-switch">New to WORKLY? <Link href="/signup">Create an account</Link></p>
    </AuthShell>
  );
}
