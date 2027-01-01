import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import "../auth.css";

export default function SignupPage() {
  return (
    <AuthShell title="Create your account" description="Join a global community built around work, talent and opportunity.">
      <form className="auth-form" action="#" method="get">
        <div className="auth-field">
          <label htmlFor="fullName">Full name</label>
          <input id="fullName" name="fullName" type="text" autoComplete="name" placeholder="Your full name" required />
        </div>
        <div className="auth-field">
          <label htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
        </div>
        <div className="auth-field">
          <label htmlFor="accountType">I am joining as</label>
          <select id="accountType" name="accountType" defaultValue="job-seeker">
            <option value="job-seeker">Job seeker / Professional</option>
            <option value="employer">Employer / Recruiter</option>
          </select>
        </div>
        <div className="auth-field">
          <label htmlFor="password">Create password</label>
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" required />
        </div>
        <button className="auth-submit" type="button" disabled title="Authentication is being connected">Create account</button>
        <p className="auth-legal">By continuing, you agree to WORKLY's Terms of Service and Privacy Policy.</p>
      </form>
      <p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p>
    </AuthShell>
  );
}
