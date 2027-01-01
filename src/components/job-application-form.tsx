"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function JobApplicationForm({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [coverLetter, setCoverLetter] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setSuccess("");
    try {
      const response = await fetch(`/api/jobs/${jobId}/apply`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ coverLetter, resumeUrl }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) { router.push("/login"); return; }
      if (!response.ok) throw new Error(data.error || "Application could not be submitted.");
      setSuccess("Your application has been submitted.");
      setCoverLetter(""); setResumeUrl("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Application could not be submitted.");
    } finally { setBusy(false); }
  }

  return <form className="application-form" onSubmit={submit}>
    <h2>Apply for this role</h2>
    <p className="muted">Introduce yourself and explain why you are a good fit.</p>
    <label htmlFor="cover-letter">Cover letter</label>
    <textarea id="cover-letter" rows={7} minLength={40} maxLength={5000} required value={coverLetter} onChange={e=>setCoverLetter(e.target.value)} placeholder="Write a short introduction and explain your relevant experience." />
    <label htmlFor="resume-url">Resume or portfolio link (optional)</label>
    <input id="resume-url" type="url" value={resumeUrl} onChange={e=>setResumeUrl(e.target.value)} placeholder="https://..." />
    {error && <p className="form-error" role="alert">{error}</p>}
    {success && <p className="form-success" role="status">{success}</p>}
    <button className="employer-submit" disabled={busy}>{busy ? "Submitting…" : "Submit application"}</button>
    <small>One application is allowed per account for each vacancy.</small>
  </form>;
}
