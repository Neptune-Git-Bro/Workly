"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Skill = { id: string; name: string };
type Experience = { id: string; job_title: string; company: string; location: string | null; employment_type: string | null; start_date: string | null; end_date: string | null; is_current: boolean; description: string | null };
type Education = { id: string; institution: string; qualification: string | null; field_of_study: string | null; start_year: number | null; end_year: number | null; description: string | null };

const emptyExperience = { jobTitle: "", company: "", location: "", employmentType: "", startDate: "", endDate: "", isCurrent: false, description: "" };
const emptyEducation = { institution: "", qualification: "", fieldOfStudy: "", startYear: "", endYear: "", description: "" };

export function ProfileDetailsEditor() {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [experience, setExperience] = useState<Experience[]>([]);
  const [education, setEducation] = useState<Education[]>([]);
  const [skill, setSkill] = useState("");
  const [work, setWork] = useState(emptyExperience);
  const [study, setStudy] = useState(emptyEducation);
  const [basics, setBasics] = useState({ headline: "", bio: "", location: "", website_url: "" });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load() {
    const [detailsResponse, profileResponse] = await Promise.all([
      fetch("/api/profile/details", { cache: "no-store" }),
      fetch("/api/profile", { cache: "no-store" })
    ]);
    const [details, profile] = await Promise.all([detailsResponse.json(), profileResponse.json()]);
    if (!detailsResponse.ok) throw new Error(details.error || "Could not load profile details.");
    setSkills(details.skills || []);
    setExperience(details.experience || []);
    setEducation(details.education || []);
    setBasics({
      headline: profile.profile?.headline || "",
      bio: profile.profile?.bio || "",
      location: profile.profile?.location || "",
      website_url: profile.profile?.website_url || ""
    });
  }

  useEffect(() => {
    load().catch(e => setError(e instanceof Error ? e.message : "Could not load profile details.")).finally(() => setLoading(false));
  }, []);

  const completion = useMemo(() => {
    const checks = [
      Boolean(basics.headline.trim()),
      Boolean(basics.bio.trim()),
      Boolean(basics.location.trim()),
      Boolean(basics.website_url.trim()),
      skills.length > 0,
      experience.length > 0,
      education.length > 0
    ];
    return Math.round(checks.filter(Boolean).length / checks.length * 100);
  }, [basics, skills, experience, education]);

  async function add(type: "skill" | "experience" | "education", payload: Record<string, unknown>, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(type); setError(""); setSuccess("");
    try {
      const response = await fetch("/api/profile/details", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, ...payload }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not save this item.");
      if (type === "skill") { setSkills(current => [...current, data.item]); setSkill(""); }
      if (type === "experience") { setExperience(current => [data.item, ...current]); setWork(emptyExperience); }
      if (type === "education") { setEducation(current => [data.item, ...current]); setStudy(emptyEducation); }
      setSuccess("Saved to your profile.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save this item."); }
    finally { setBusy(""); }
  }

  async function remove(type: "skill" | "experience" | "education", id: string) {
    setBusy(id); setError(""); setSuccess("");
    try {
      const response = await fetch(`/api/profile/details?type=${type}&id=${id}`, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not remove this item.");
      if (type === "skill") setSkills(items => items.filter(item => item.id !== id));
      if (type === "experience") setExperience(items => items.filter(item => item.id !== id));
      if (type === "education") setEducation(items => items.filter(item => item.id !== id));
      setSuccess("Removed from your profile.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not remove this item."); }
    finally { setBusy(""); }
  }

  const field = "profile-detail-input";
  const label = "profile-detail-label";
  const section = "profile-detail-section";

  return (
    <section className="profile-details-editor">
      <div className="profile-completion">
        <div><span className="profile-detail-kicker">PROFILE COMPLETION</span><strong>{completion}% complete</strong></div>
        <div className="profile-completion-track"><span style={{ width: `${completion}%` }} /></div>
        <p>Fill in the sections below to give employers and other professionals a fuller picture of your background.</p>
      </div>
      {error && <p className="onboarding-alert error" role="alert">{error}</p>}
      {success && <p className="onboarding-alert success" role="status">{success}</p>}
      {loading ? <div className="onboarding-loading">Loading your experience and education…</div> : <>
        <section className={section}>
          <div className="profile-detail-heading"><div><h2>Skills</h2><p>Add the skills you use in your work.</p></div><span>{skills.length}</span></div>
          <form className="profile-detail-inline-form" onSubmit={e => add("skill", { name: skill }, e)}>
            <input className={field} aria-label="Add a skill" value={skill} onChange={e => setSkill(e.target.value)} maxLength={80} placeholder="e.g. JavaScript, Project management" />
            <button className="onboarding-save" disabled={busy === "skill" || !skill.trim()}>{busy === "skill" ? "Adding…" : "Add skill"}</button>
          </form>
          <div className="profile-skill-list">{skills.map(item => <span className="profile-skill-chip" key={item.id}>{item.name}<button type="button" aria-label={`Remove ${item.name}`} onClick={() => remove("skill", item.id)} disabled={busy === item.id}>×</button></span>)}</div>
          {!skills.length && <p className="profile-detail-empty">Your skills will appear here.</p>}
        </section>

        <section className={section}>
          <div className="profile-detail-heading"><div><h2>Work experience</h2><p>Show where you have worked and what you did.</p></div><span>{experience.length}</span></div>
          {experience.map(item => <article className="profile-detail-entry" key={item.id}><div><strong>{item.job_title}</strong><p>{item.company}{item.location ? ` · ${item.location}` : ""}</p><small>{item.start_date || "Start date not set"} to {item.is_current ? "Present" : item.end_date || "Present"}</small>{item.description && <p className="profile-detail-description">{item.description}</p>}</div><button type="button" onClick={() => remove("experience", item.id)} disabled={busy === item.id}>Remove</button></article>)}
          <form className="profile-detail-form" onSubmit={e => add("experience", work, e)}>
            <div className="profile-detail-grid">
              <label className={label}>Job title<input className={field} required maxLength={120} value={work.jobTitle} onChange={e => setWork(v => ({ ...v, jobTitle: e.target.value }))} placeholder="Frontend Developer" /></label>
              <label className={label}>Company<input className={field} required maxLength={120} value={work.company} onChange={e => setWork(v => ({ ...v, company: e.target.value }))} placeholder="Company name" /></label>
              <label className={label}>Location<input className={field} maxLength={100} value={work.location} onChange={e => setWork(v => ({ ...v, location: e.target.value }))} placeholder="City or remote" /></label>
              <label className={label}>Employment type<select className={field} value={work.employmentType} onChange={e => setWork(v => ({ ...v, employmentType: e.target.value }))}><option value="">Choose type</option><option>Full-time</option><option>Part-time</option><option>Contract</option><option>Internship</option><option>Freelance</option><option>Self-employed</option></select></label>
              <label className={label}>Start date<input className={field} type="date" value={work.startDate} onChange={e => setWork(v => ({ ...v, startDate: e.target.value }))} /></label>
              <label className={label}>End date<input className={field} type="date" disabled={work.isCurrent} value={work.endDate} onChange={e => setWork(v => ({ ...v, endDate: e.target.value }))} /></label>
            </div>
            <label className="profile-detail-checkbox"><input type="checkbox" checked={work.isCurrent} onChange={e => setWork(v => ({ ...v, isCurrent: e.target.checked, endDate: "" }))} /> I currently work here</label>
            <label className={label}>Description<textarea className={field} rows={3} maxLength={1200} value={work.description} onChange={e => setWork(v => ({ ...v, description: e.target.value }))} placeholder="A short summary of your responsibilities and results." /></label>
            <button className="onboarding-save" disabled={busy === "experience" || !work.jobTitle.trim() || !work.company.trim()}>{busy === "experience" ? "Saving…" : "Add experience"}</button>
          </form>
          {!experience.length && <p className="profile-detail-empty">No work experience added yet. You can include internships, freelance work and projects.</p>}
        </section>

        <section className={section}>
          <div className="profile-detail-heading"><div><h2>Education</h2><p>Add schools, qualifications and courses.</p></div><span>{education.length}</span></div>
          {education.map(item => <article className="profile-detail-entry" key={item.id}><div><strong>{item.institution}</strong><p>{[item.qualification, item.field_of_study].filter(Boolean).join(" · ")}</p><small>{item.start_year || "Year not set"}{item.end_year ? ` to ${item.end_year}` : ""}</small>{item.description && <p className="profile-detail-description">{item.description}</p>}</div><button type="button" onClick={() => remove("education", item.id)} disabled={busy === item.id}>Remove</button></article>)}
          <form className="profile-detail-form" onSubmit={e => add("education", { ...study, startYear: study.startYear ? Number(study.startYear) : null, endYear: study.endYear ? Number(study.endYear) : null }, e)}>
            <label className={label}>Institution<input className={field} required maxLength={160} value={study.institution} onChange={e => setStudy(v => ({ ...v, institution: e.target.value }))} placeholder="University or institution" /></label>
            <div className="profile-detail-grid">
              <label className={label}>Qualification<input className={field} maxLength={120} value={study.qualification} onChange={e => setStudy(v => ({ ...v, qualification: e.target.value }))} placeholder="BEng, BSc, Diploma…" /></label>
              <label className={label}>Field of study<input className={field} maxLength={120} value={study.fieldOfStudy} onChange={e => setStudy(v => ({ ...v, fieldOfStudy: e.target.value }))} placeholder="Civil Engineering" /></label>
              <label className={label}>Start year<input className={field} type="number" min="1950" max="2150" value={study.startYear} onChange={e => setStudy(v => ({ ...v, startYear: e.target.value }))} placeholder="2022" /></label>
              <label className={label}>End year<input className={field} type="number" min="1950" max="2150" value={study.endYear} onChange={e => setStudy(v => ({ ...v, endYear: e.target.value }))} placeholder="2026" /></label>
            </div>
            <label className={label}>Additional details<textarea className={field} rows={2} maxLength={800} value={study.description} onChange={e => setStudy(v => ({ ...v, description: e.target.value }))} placeholder="Optional details" /></label>
            <button className="onboarding-save" disabled={busy === "education" || !study.institution.trim()}>{busy === "education" ? "Saving…" : "Add education"}</button>
          </form>
          {!education.length && <p className="profile-detail-empty">Your education history will appear here.</p>}
        </section>
      </>}
    </section>
  );
}
