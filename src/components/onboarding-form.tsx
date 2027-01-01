"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, BriefcaseBusiness, CheckCircle2, Globe2, Camera, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { ProfileDetailsEditor } from "@/components/profile-details-editor";

type Profile = {
  account_type: "job-seeker" | "employer";
  username: string | null;
  headline: string | null;
  bio: string | null;
  location: string | null;
  website_url: string | null;
  profile_visibility: string;
};

async function prepareAvatar(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Choose a JPG, PNG or WEBP image.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Your image must be smaller than 5 MB.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This image could not be prepared.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const data = canvas.toDataURL("image/jpeg", 0.78);
  if (data.length > 700000) throw new Error("That image is still too large. Choose a smaller image.");
  return data;
}

export function OnboardingForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [headline, setHeadline] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [profileVisibility, setProfileVisibility] = useState("public");
  const [imageBusy, setImageBusy] = useState(false);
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
        setUserId(data.user?.id || "");
        setName(data.user?.name || "Welcome to WORKLY");
        setEmail(data.user?.email || "");
        setProfile(data.profile);
        setHeadline(data.profile?.headline || "");
        setLocation(data.profile?.location || "");
        setBio(data.profile?.bio || "");
        setWebsiteUrl(data.profile?.website_url || "");
        setAvatarUrl(data.profile?.avatar_url ?? data.user?.image ?? "");
        setProfileVisibility(data.profile?.profile_visibility || "public");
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
        body: JSON.stringify({ headline, location, bio, websiteUrl, avatarUrl, profileVisibility }),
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

  async function chooseAvatar(file?: File) {
    if (!file) return;
    setImageBusy(true);
    setError("");
    try { setAvatarUrl(await prepareAvatar(file)); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not prepare that image."); }
    finally { setImageBusy(false); }
  }

  const isEmployer = profile?.account_type === "employer";

  return (
    <main className="onboarding-page">
      <header className="onboarding-topbar">
        <Link href="/" className="onboarding-brand"><img src="/workly-logo.jpg" alt="WORKLY" /></Link>
        <div className="onboarding-top-actions">{userId && <Link className="onboarding-step" href={`/people/${userId}`}>View saved profile</Link>}<span className="onboarding-step">Profile setup</span><ThemeToggle /></div>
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
                <div className="onboarding-avatar" style={{ overflow: "hidden", padding: 0 }}>
                  {avatarUrl ? <img src={avatarUrl} alt="Profile preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : name.slice(0, 1).toUpperCase() || "W"}
                </div>
                <div className="onboarding-identity-details"><strong>{name}</strong><span>{email}</span><small>{isEmployer ? "Employer account" : "Professional account"}</small>
                  <div className="onboarding-avatar-actions">
                    <label className="onboarding-image-button"><Camera size={15} />{imageBusy ? "Preparing…" : avatarUrl ? "Change photo" : "Upload photo"}
                      <input type="file" accept="image/jpeg,image/png,image/webp" disabled={imageBusy} onChange={(event) => { void chooseAvatar(event.target.files?.[0]); event.currentTarget.value = ""; }} />
                    </label>
                    {avatarUrl && <button type="button" className="onboarding-image-remove" onClick={() => setAvatarUrl("")}><X size={14} /> Remove</button>}
                  </div>
                </div>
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
              <div className="onboarding-field">
                <label htmlFor="visibility">Who can see your profile?</label>
                <select id="visibility" value={profileVisibility} onChange={(event) => setProfileVisibility(event.target.value)}>
                  <option value="public">Everyone on WORKLY</option>
                  <option value="members">Signed in members</option>
                  <option value="private">Only me</option>
                </select>
              </div>

              {error && <p className="onboarding-alert error" role="alert">{error}</p>}
              {success && <p className="onboarding-alert success" role="status"><CheckCircle2 size={17} />{success}</p>}
              <div className="onboarding-actions">
                <button className="onboarding-save" type="submit" disabled={saving || loading}>{saving ? "Saving profile…" : "Save and continue"}</button>
                <button className="onboarding-skip" type="button" onClick={() => router.push("/")}>I'll do this later</button>
              </div>
            </form>
          )}
          {!loading && <ProfileDetailsEditor />}
        </section>

        <aside className="onboarding-aside">
          <div className="onboarding-aside-icon"><Globe2 size={24} /></div>
          <div className="profile-live-preview">
            <div className="onboarding-avatar" style={{ overflow: "hidden", padding: 0, marginBottom: 12 }}>{avatarUrl ? <img src={avatarUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : name.slice(0, 1).toUpperCase() || "W"}</div>
            <strong>{name || "Your name"}</strong>
            <p>{headline || "Your professional headline will appear here."}</p>
            {location && <small>{location}</small>}
            {bio && <p>{bio}</p>}
            {websiteUrl && <small>{websiteUrl}</small>}
            <span className="profile-preview-label">LIVE PREVIEW</span>
          </div>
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
