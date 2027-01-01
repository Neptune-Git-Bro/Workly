"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export function EmployerJobForm() {
  const router = useRouter();
  const [companyName, setCompanyName] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [workplaceType, setWorkplaceType] = useState("remote");
  const [employmentType, setEmploymentType] = useState("full-time");
  const [salaryCurrency, setSalaryCurrency] = useState("USD");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName, title, description, location, workplaceType, employmentType,
          salaryCurrency, salaryMin, salaryMax,
          skills: skillsText.split(",").map((skill) => skill.trim()).filter(Boolean),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) throw new Error(data.error || "Could not publish this vacancy.");
      router.push("/employer/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not publish this vacancy.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="employer-page">
      <header className="employer-topbar">
        <Link href="/" className="brand"><img className="brand-image" src="/workly-logo.jpg" alt="WORKLY" /></Link>
        <Link href="/" className="employer-back"><ArrowLeft size={16} /> Back to jobs</Link>
      </header>
      <section className="employer-layout">
        <div>
          <p className="eyebrow">EMPLOYER WORKSPACE</p>
          <h1 className="page-title">Publish a job vacancy.</h1>
          <p className="muted employer-lead">Share a clear description of the role and help the right people find your opportunity.</p>
        </div>
        <form className="employer-form" onSubmit={submit}>
          <div className="employer-field">
            <label htmlFor="company">Company name</label>
            <input id="company" required maxLength={120} value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Your company or organisation" />
          </div>
          <div className="employer-field">
            <label htmlFor="job-title">Job title</label>
            <input id="job-title" required maxLength={140} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Product Designer" />
          </div>
          <div className="employer-field">
            <label htmlFor="job-description">Job description</label>
            <textarea id="job-description" required minLength={40} maxLength={8000} rows={8} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the responsibilities, requirements and what the successful candidate will do." />
            <small>{description.length}/8000 characters. At least 40 required.</small>
          </div>
          <div className="employer-field">
            <label htmlFor="job-location">Location</label>
            <input id="job-location" maxLength={120} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, country or Worldwide" />
          </div>
          <div className="employer-grid">
            <div className="employer-field">
              <label htmlFor="workplace">Workplace</label>
              <select id="workplace" value={workplaceType} onChange={(e) => setWorkplaceType(e.target.value)}>
                <option value="remote">Remote</option><option value="hybrid">Hybrid</option><option value="onsite">On-site</option>
              </select>
            </div>
            <div className="employer-field">
              <label htmlFor="employment">Employment type</label>
              <select id="employment" value={employmentType} onChange={(e) => setEmploymentType(e.target.value)}>
                <option value="full-time">Full-time</option><option value="part-time">Part-time</option><option value="contract">Contract</option><option value="internship">Internship</option><option value="temporary">Temporary</option>
              </select>
            </div>
          </div>
          <div className="employer-field">
            <label>Salary range (optional)</label>
            <div className="employer-grid salary-grid">
              <select aria-label="Salary currency" value={salaryCurrency} onChange={(e) => setSalaryCurrency(e.target.value)}>
                <option value="USD">USD</option><option value="NGN">NGN</option><option value="GBP">GBP</option><option value="EUR">EUR</option><option value="CAD">CAD</option><option value="AUD">AUD</option>
              </select>
              <input aria-label="Minimum salary" type="number" min="0" value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} placeholder="Minimum" />
              <input aria-label="Maximum salary" type="number" min="0" value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} placeholder="Maximum" />
            </div>
          </div>
          <div className="employer-field">
            <label htmlFor="skills">Skills (comma separated)</label>
            <input id="skills" value={skillsText} onChange={(e) => setSkillsText(e.target.value)} placeholder="React, TypeScript, UI design" />
          </div>
          {error && <p className="employer-error" role="alert">{error}</p>}
          <button className="employer-submit" type="submit" disabled={saving}>{saving ? "Publishing…" : "Publish vacancy"}</button>
          <p className="employer-footnote">Only employer accounts can publish vacancies. Published jobs are visible publicly.</p>
        </form>
      </section>
    </main>
  );
}
