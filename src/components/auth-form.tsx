"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

type AuthFormProps = {
  mode: "login" | "signup";
};

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accountType, setAccountType] = useState<"job-seeker" | "employer">("job-seeker");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"form" | "verify">( "form");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function ensureProfile(type: "job-seeker" | "employer") {
    const response = await fetch("/api/profile/bootstrap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountType: type }),
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload.error || "Your profile could not be prepared. Please try again.");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setMessage("");

    try {
      if (step === "verify") {
        await authClient.emailOtp.verifyEmail({ email: email.trim(), otp: code.trim() });
        await ensureProfile(accountType);
        setMessage("Email verified. Your WORKLY account is ready.");
        router.push("/onboarding");
        router.refresh();
        return;
      }

      if (isSignup) {
        await authClient.signUp.email({
          name: name.trim(),
          email: email.trim(),
          password,
        });
        setStep("verify");
        setMessage("We sent a verification code to your email. Enter it below to finish creating your account.");
      } else {
        await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        await ensureProfile("job-seeker");
        router.push("/onboarding");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function resendCode() {
    setPending(true);
    setError("");
    setMessage("");
    try {
      await authClient.emailOtp.sendVerificationOtp({
        email: email.trim(),
        type: "email-verification",
      });
      setMessage("A new verification code has been sent.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend the code.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      {step === "verify" ? (
        <>
          <div className="auth-field">
            <label htmlFor="verification-code">Email verification code</label>
            <input
              id="verification-code"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="Enter the 6-digit code"
              required
            />
          </div>
          <button className="auth-submit" type="submit" disabled={pending || code.length !== 6}>
            {pending ? "Verifying..." : "Verify email"}
          </button>
          <button className="auth-secondary" type="button" onClick={resendCode} disabled={pending}>
            Resend code
          </button>
        </>
      ) : (
        <>
          {isSignup && (
            <div className="auth-field">
              <label htmlFor="fullName">Full name</label>
              <input id="fullName" name="fullName" type="text" autoComplete="name" placeholder="Your full name" value={name} onChange={(event) => setName(event.target.value)} required />
            </div>
          )}
          <div className="auth-field">
            <label htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </div>
          {isSignup && (
            <div className="auth-field">
              <label htmlFor="accountType">I am joining as</label>
              <select id="accountType" name="accountType" value={accountType} onChange={(event) => setAccountType(event.target.value as "job-seeker" | "employer")}>
                <option value="job-seeker">Job seeker / Professional</option>
                <option value="employer">Employer / Recruiter</option>
              </select>
            </div>
          )}
          <div className="auth-field">
            <div className="auth-password-row">
              <label htmlFor="password">{isSignup ? "Create password" : "Password"}</label>
              {!isSignup && <a href="/forgot-password">Forgot password?</a>}
            </div>
            <input id="password" name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} minLength={8} placeholder={isSignup ? "At least 8 characters" : "Enter your password"} value={password} onChange={(event) => setPassword(event.target.value)} required />
          </div>
          <button className="auth-submit" type="submit" disabled={pending}>
            {pending ? (isSignup ? "Creating account..." : "Signing in...") : (isSignup ? "Create account" : "Sign in")}
          </button>
          {isSignup && <p className="auth-legal">By continuing, you agree to WORKLY's Terms of Service and Privacy Policy.</p>}
        </>
      )}
      {message && <p className="auth-message" role="status">{message}</p>}
      {error && <p className="auth-error" role="alert">{error}</p>}
    </form>
  );
}
