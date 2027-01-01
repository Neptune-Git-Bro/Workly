"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export function ForgotPasswordForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<"email" | "code" | "password">("email");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setMessage("");
    try {
      if (step === "email") {
        const result = await authClient.forgetPassword.emailOtp({ email: email.trim() });
        if (result.error) throw new Error(result.error.message || "Could not send a reset code.");
        setStep("code");
        setMessage("If an account exists for that email, a password reset code has been sent.");
      } else if (step === "code") {
        const result = await authClient.emailOtp.checkVerificationOtp({
          email: email.trim(),
          otp: code.trim(),
          type: "forget-password",
        });
        if (result.error) throw new Error(result.error.message || "That code is invalid or expired.");
        setStep("password");
        setMessage("Code confirmed. Choose a new password.");
      } else {
        const result = await authClient.emailOtp.resetPassword({
          email: email.trim(),
          otp: code.trim(),
          password,
        });
        if (result.error) throw new Error(result.error.message || "Could not reset your password.");
        setMessage("Password updated. You can now sign in.");
        router.push("/login");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={submit}>
      {step === "email" && (
        <div className="auth-field">
          <label htmlFor="reset-email">Email address</label>
          <input id="reset-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required />
        </div>
      )}
      {step === "code" && (
        <div className="auth-field">
          <label htmlFor="reset-code">Password reset code</label>
          <input id="reset-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="Enter the 6-digit code" required />
        </div>
      )}
      {step === "password" && (
        <div className="auth-field">
          <label htmlFor="new-password">New password</label>
          <input id="new-password" type="password" autoComplete="new-password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" required />
        </div>
      )}
      <button className="auth-submit" type="submit" disabled={pending || (step === "code" && code.length !== 6)}>
        {pending ? "Please wait..." : step === "email" ? "Send reset code" : step === "code" ? "Verify code" : "Update password"}
      </button>
      {message && <p className="auth-message" role="status">{message}</p>}
      {error && <p className="auth-error" role="alert">{error}</p>}
    </form>
  );
}
