"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

type Profile = {
  id: string; name: string; image: string | null; account_type: string; username: string | null;
  headline: string | null; bio: string | null; location: string | null; website_url: string | null;
  followers_count: number; following_count: number; is_following: boolean; profile_visibility: string;
};
type Post = { id: string; content: string; created_at: string };
type Skill = { id: string; name: string };
type Experience = { id: string; job_title: string; company: string; location: string | null; employment_type: string | null; start_date: string | null; end_date: string | null; is_current: boolean; description: string | null };
type Education = { id: string; institution: string; qualification: string | null; field_of_study: string | null; start_year: number | null; end_year: number | null; description: string | null };

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase() || "W";
}

export default function ProfessionalProfilePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [experience, setExperience] = useState<Experience[]>([]);
  const [education, setEducation] = useState<Education[]>([]);
  const [viewerId, setViewerId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadProfile = useCallback(async () => {
    const response = await fetch(`/api/profiles/${params.id}`, { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) { router.replace("/login"); return; }
    if (!response.ok) throw new Error(data.error || "Could not load this profile.");
    setProfile(data.profile);
    setPosts(data.posts || []);
    setSkills(data.skills || []);
    setExperience(data.experience || []);
    setEducation(data.education || []);
    setViewerId(data.viewerId || "");
  }, [params.id, router]);

  useEffect(() => {
    let active = true;
    loadProfile().catch(error => { if (active) setError(error instanceof Error ? error.message : "Could not load this profile."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadProfile]);

  async function toggleFollow() {
    if (!profile || busy) return;
    const wasFollowing = profile.is_following;
    setBusy(true);
    setError("");
    setProfile(current => current ? { ...current, is_following: !wasFollowing, followers_count: current.followers_count + (wasFollowing ? -1 : 1) } : current);
    try {
      const response = await fetch("/api/network/follow", {
        method: wasFollowing ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: profile.id })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not update your network.");
    } catch (error) {
      setProfile(current => current ? { ...current, is_following: wasFollowing, followers_count: current.followers_count + (wasFollowing ? 1 : -1) } : current);
      setError(error instanceof Error ? error.message : "Could not update your network.");
    } finally { setBusy(false); }
  }

  return (
    <main className="public-profile-page">
      <header className="employer-topbar">
        <Link href="/" className="brand"><img className="brand-image" src="/workly-logo.jpg" alt="WORKLY" /></Link>
        <div className="dashboard-actions"><Link href="/network" className="employer-back">My network</Link><Link href="/career" className="employer-back">My career</Link></div>
      </header>
      <div className="public-profile-layout">
        {loading ? <div className="panel">Loading profile…</div> : profile ? <>
          <section className="public-profile-card">
            <div className="public-profile-cover" />
            <div className="public-profile-main">
              <div className="public-profile-avatar">{profile.image ? <img src={profile.image} alt="" /> : initials(profile.name)}</div>
              <div className="public-profile-actions">
                {profile.id === viewerId
                  ? <Link className="public-profile-edit" href="/onboarding">Edit profile</Link>
                  : <button className={profile.is_following ? "network-follow following" : "network-follow"} onClick={toggleFollow} disabled={busy}>{busy ? "Please wait…" : profile.is_following ? "Following" : "Follow"}</button>}
              </div>
              <h1>{profile.name}</h1>
              <p className="public-profile-headline">{profile.headline || (profile.account_type === "employer" ? "Employer on WORKLY" : "WORKLY member")}</p>
              <div className="public-profile-meta">{profile.location && <span>{profile.location}</span>}<span>{profile.account_type === "employer" ? "Employer" : "Professional"}</span></div>
              <div className="public-profile-counts"><span><strong>{profile.followers_count}</strong> followers</span><span><strong>{profile.following_count}</strong> following</span></div>
              {profile.bio && <div className="public-profile-about"><h2>About</h2><p>{profile.bio}</p></div>}
              {profile.website_url && <a className="public-profile-website" href={profile.website_url} target="_blank" rel="noreferrer">Visit website or portfolio</a>}
            </div>
          </section>
          {error && <p className="form-error" role="alert">{error}</p>}
          {skills.length > 0 && <section className="public-profile-section"><h2>Skills</h2><div className="profile-skill-list">{skills.map(item => <span className="profile-skill-chip" key={item.id}>{item.name}</span>)}</div></section>}
          {experience.length > 0 && <section className="public-profile-section"><h2>Work experience</h2>{experience.map(item => <article className="profile-detail-entry" key={item.id}><div><strong>{item.job_title}</strong><p>{item.company}{item.location ? ` · ${item.location}` : ""}</p><small>{item.start_date || "Start date not set"} to {item.is_current ? "Present" : item.end_date || "Present"}{item.employment_type ? ` · ${item.employment_type}` : ""}</small>{item.description && <p className="profile-detail-description">{item.description}</p>}</div></article>)}</section>}
          {education.length > 0 && <section className="public-profile-section"><h2>Education</h2>{education.map(item => <article className="profile-detail-entry" key={item.id}><div><strong>{item.institution}</strong><p>{[item.qualification, item.field_of_study].filter(Boolean).join(" · ")}</p><small>{item.start_year || "Year not set"}{item.end_year ? ` to ${item.end_year}` : ""}</small>{item.description && <p className="profile-detail-description">{item.description}</p>}</div></article>)}</section>}
          <section className="public-profile-posts">
            <div className="career-heading"><h2>Recent updates</h2><span className="muted">{posts.length} posts</span></div>
            {posts.length ? posts.map(post => <article className="network-post" key={post.id}><time>{new Date(post.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</time><p className="network-post-content">{post.content}</p></article>) : <div className="panel"><h3>No updates yet</h3><p className="muted">When this professional shares something with the community, it will show up here.</p></div>}
          </section>
        </> : <div className="panel"><h2>Profile unavailable</h2><p className="muted">{error || "This profile could not be found."}</p><Link className="text-link" href="/network">Back to your network</Link></div>}
      </div>
    </main>
  );
}
