"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, BriefcaseBusiness, CheckCircle2, Globe2 } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

type Profile = {
  account_type: "job-seeker" | "employer";
  username: string | null;
  headline: string | null;
  bio: string | null;
  location: string | null;
  website_url: string | null;
  profile_visibility: string;
};

export function OnboardingForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [headline, setHeadline] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/profile", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (response.status === 401) {
          router.replace("/login");
          return;
        }
        if (!response.ok) throw new Error(data.error || "Could not load your profile.");
        if (!active) return;
        setName(data.user?.name || "Welcome to WORKLY");
        setEmail(data.user?.email || "");
        setProfile(data.profile);
        setHeadline(data.profile?.headline || "");
        setLocation(data.profile?.location || "");
        setBio(data.profile?.bio || "");
        setWebsiteUrl(data.profile?.website_url || "");
      })
      .catch((err) => { if (active) setError(err instanceof Error ? err.message : "Could not load your profile."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ headline, location, bio, websiteUrl }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not save your profile.");
      setProfile(data.profile);
      setSuccess("Your profile has been saved.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  }

  const isEmployer = profile?.account_type === "employer";

  return (
    <main className="onboarding-page">
      <header className="onboarding-topbar">
        <Link href="/" className="onboarding-brand"><img src="/workly-logo.svg" alt="WORKLY" /></Link>
        <div className="onboarding-top-actions"><span className="onboarding-step">Profile setup</span><ThemeToggle /></div>
      </header>
      <div className="onboarding-layout">
        <section className="onboarding-main">
          <Link href="/" className="onboarding-back"><ArrowLeft size={17} /> Back to home</Link>
          <p className="onboarding-eyebrow">LET'S GET YOU STARTED</p>
          <h1>Build your professional profile.</h1>
          <p className="onboarding-lead">Give people and opportunities a clear picture of who you are. You can update these details anytime.</p>

          {loading ? <div className="onboarding-loading">Loading your profile…</div> : (
            <form className="onboarding-form" onSubmit={saveProfile}>
              <div className="onboarding-identity">
                <div className="onboarding-avatar">{name.slice(0, 1).toUpperCase() || "W"}</div>
                <div><strong>{name}</strong><span>{email}</span><small>{isEmployer ? "Employer account" : "Professional account"}</small></div>
              </div>

              <div className="onboarding-field">
                <label htmlFor="headline">{isEmployer ? "Your role or company position" : "Professional headline"}</label>
                <input id="headline" value={headline} onChange={(event) => setHeadline(event.target.value)} maxLength={120} placeholder={isEmployer ? "e.g. Talent Lead at Acme" : "e.g. Frontend Developer | React and TypeScript"} />
                <small>A short line that describes what you do.</small>
              </div>

              <div className="onboarding-field">
                <label htmlFor="location">Location</label>
                <input id="location" value={location} onChange={(event) => setLocation(event.target.value)} maxLength={100} placeholder="City, country or remote" />
              </div>

              <div className="onboarding-field">
                <label htmlFor="bio">About you</label>
                <textarea id="bio" value={bio} onChange={(event) => setBio(event.target.value)} maxLength={500} rows={5} placeholder="Share a little about your experience, interests and what you're looking to do." />
                <small>{bio.length}/500 characters</small>
              </div>

              <div className="onboarding-field">
                <label htmlFor="website">Website or portfolio <span>Optional</span></label>
                <input id="website" type="url" value={websiteUrl} onChange={(event) => setWebsiteUrl(event.target.value)} placeholder="https://yourwebsite.com" />
              </div>

              {error && <p className="onboarding-alert error" role="alert">{error}</p>}
              {success && <p className="onboarding-alert success" role="status"><CheckCircle2 size={17} />{success}</p>}
              <div className="onboarding-actions">
                <button className="onboarding-save" type="submit" disabled={saving || loading}>{saving ? "Saving profile…" : "Save and continue"}</button>
                <button className="onboarding-skip" type="button" onClick={() => router.push("/")}>I'll do this later</button>
              </div>
            </form>
          )}
        </section>

        <aside className="onboarding-aside">
          <div className="onboarding-aside-icon"><Globe2 size={24} /></div>
          <h2>Your next opportunity starts with being seen.</h2>
          <p>A complete profile helps other professionals understand your background and helps you present yourself clearly.</p>
          <div className="onboarding-benefit"><CheckCircle2 size={18} /><span>Showcase your professional identity</span></div>
          <div className="onboarding-benefit"><CheckCircle2 size={18} /><span>Make your skills and goals easier to understand</span></div>
          <div className="onboarding-benefit"><CheckCircle2 size={18} /><span>Build connections across the global community</span></div>
          <div className="onboarding-aside-note"><BriefcaseBusiness size={17} /> You can add work history, education and skills later.</div>
        </aside>
      </div>
    </main>
  );
}
