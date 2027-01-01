"use client";

import {
  Bell, Bookmark, BriefcaseBusiness, Building2, CheckCircle2, Globe2, Home,
  MapPin, MessageCircle, Search, Settings2, Users, Wallet, CircleUserRound, Plus
} from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

type Job = {
  id: string;
  company_name: string;
  title: string;
  description: string;
  location: string | null;
  workplace_type: "remote" | "hybrid" | "onsite";
  employment_type: string;
  salary_min: string | number | null;
  salary_max: string | number | null;
  salary_currency: string;
  skills: string[];
  published_at: string | null;
};

const navPrimary = [
  { label: "Home", icon: Home, href: "/" },
  { label: "Find jobs", icon: BriefcaseBusiness, href: "/#jobs" },
  { label: "My network", icon: Users, href: "/network" },
  { label: "Messages", icon: MessageCircle, href: "/messages" },
  { label: "Companies", icon: Building2, href: "/companies" },
];
const navManage = [
  { label: "My career", icon: BriefcaseBusiness, href: "/career" },
  { label: "Saved jobs", icon: Bookmark, href: "/career#saved" },
  { label: "Preferences", icon: Settings2, href: "/settings" },
];

function salaryLabel(job: Job) {
  if (job.salary_min == null && job.salary_max == null) return "Salary not specified";
  const format = (value: string | number) => new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(Number(value));
  const range = job.salary_min != null && job.salary_max != null
    ? `${format(job.salary_min)} – ${format(job.salary_max)}`
    : job.salary_min != null ? `From ${format(job.salary_min)}` : `Up to ${format(job.salary_max as string | number)}`;
  return `${job.salary_currency} ${range}`;
}

function postedLabel(value: string | null) {
  if (!value) return "Recently posted";
  const days = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 86400000));
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
}

export default function HomePage() {
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [filter, setFilter] = useState("For you");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const [savedReady, setSavedReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [searchVersion, setSearchVersion] = useState(0);
  const [aiFilters, setAiFilters] = useState<{ workplace: string; employment: string } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/saved-jobs", { cache: "no-store" }).then(async (response) => {
      if (!response.ok) return;
      const data = await response.json().catch(() => ({}));
      if (active) setSaved(Array.isArray(data.jobs) ? data.jobs.map((job: { id: string }) => job.id) : []);
    }).catch(() => {}).finally(() => { if (active) setSavedReady(true); });
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (location.trim()) params.set("location", location.trim());
    if (aiFilters?.workplace) params.set("workplace", aiFilters.workplace);
    else if (filter === "Remote") params.set("workplace", "remote");
    if (aiFilters?.employment) params.set("employment", aiFilters.employment);
    else if (filter === "Full-time") params.set("employment", "full-time");
    else if (!aiFilters?.employment && filter === "Internship") params.set("employment", "internship");

    setLoading(true);
    fetch(`/api/jobs?${params.toString()}`, { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "Unable to load jobs.");
        if (active) setJobs(Array.isArray(data.jobs) ? data.jobs : []);
      })
      .catch((error) => {
        if (active) setNotice(error instanceof Error ? error.message : "Unable to load jobs.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [searchVersion, filter, aiFilters]);

  function searchJobs() {
    setSearchVersion((value) => value + 1);
  }

  async function searchWithAI() {
    if (query.trim().length < 3) {
      setAiMessage("Describe the role you want in at least 3 characters.");
      return;
    }
    setAiLoading(true);
    setAiMessage("");
    setNotice("");
    try {
      const response = await fetch("/api/ai/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: query.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "AI search is unavailable right now.");
      const filters = data.filters || {};
      if (typeof filters.keywords === "string") setQuery(filters.keywords);
      if (typeof filters.location === "string" && filters.location) setLocation(filters.location);
      setAiFilters({
        workplace: typeof filters.workplace === "string" ? filters.workplace : "",
        employment: typeof filters.employment === "string" ? filters.employment : "",
      });
      setFilter("For you");
      setSearchVersion((value) => value + 1);
      setAiMessage("Search updated using your description.");
    } catch (error) {
      setAiMessage(error instanceof Error ? error.message : "AI search could not understand that request.");
    } finally {
      setAiLoading(false);
    }
  }

  async function toggleSaved(id: string) {
    const wasSaved = saved.includes(id);
    setSaved((current) => wasSaved ? current.filter((item) => item !== id) : [...current, id]);
    try {
      const response = await fetch("/api/saved-jobs", {
        method: wasSaved ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: id }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) { setSaved((current) => wasSaved ? [...current, id] : current.filter((item) => item !== id)); setNotice("Sign in to save jobs across devices."); return; }
      if (!response.ok) throw new Error(data.error || "Could not update saved jobs.");
      setNotice(wasSaved ? "Job removed from your saved list." : "Job saved to your account.");
    } catch (error) {
      setSaved((current) => wasSaved ? [...current, id] : current.filter((item) => item !== id));
      setNotice(error instanceof Error ? error.message : "Could not update saved jobs.");
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="WORKLY home">
          <img className="brand-image" src="/workly-logo.jpg?v=20270101" alt="WORKLY" />
        </a>
        <label className="top-search">
          <Search size={16} />
          <input aria-label="Search WORKLY" placeholder="Search people, jobs, companies" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => event.key === "Enter" && searchJobs()} />
        </label>
        <div className="top-actions">
          <Link className="auth-nav-link" href="/employer/dashboard">Employer dashboard</Link>
          <Link className="auth-nav-link" href="/employer/jobs/new">Post a job</Link>
          <Link className="auth-nav-link" href="/login">Sign in</Link>
          <Link className="auth-nav-primary" href="/signup">Join WORKLY</Link>
          <ThemeToggle />
          <button className="icon-button" aria-label="Notifications" onClick={() => setNotice("You are all caught up.")}><Bell size={17} /></button>
        </div>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <div className="sidebar-card">
            <div className="profile-mini">
              <div className="avatar">W</div>
              <div><div className="profile-name">Welcome to WORKLY</div><div className="profile-caption">Your professional community</div></div>
            </div>
            <div className="nav-label">Workspace</div>
            {navPrimary.map(({ label, icon: Icon, href }, index) => (
              <Link key={label} href={href} className={`nav-link ${index === 0 ? "active" : ""}`}>
                <Icon size={17} strokeWidth={1.8} />{label}
              </Link>
            ))}
            <div className="nav-label">Your activity</div>
            {navManage.map(({ label, icon: Icon, href }) => (
              <Link key={label} href={href} className="nav-link">
                <Icon size={17} strokeWidth={1.8} />{label}
              </Link>
            ))}
            <div className="footer-note">A global space for work, talent and opportunity.</div>
          </div>
        </aside>

        <section className="main-column" id="jobs">
          <div className="welcome">
            <div>
              <div className="eyebrow">Your professional space</div>
              <h1 className="page-title">Find your next opportunity.</h1>
              <p className="muted small">Discover real opportunities published by employers.</p>
            </div>
            <span className="small muted"><Globe2 size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: 5 }} />A global job marketplace</span>
          </div>

          <section className="hero-panel">
            <h2>Make your next move count.</h2>
            <p>Search roles by title, skill, company or location.</p>
            <div className="hero-search">
              <input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => event.key === "Enter" && searchJobs()} placeholder="Job title, skill or company" aria-label="Job title, skill or company" />
              <input value={location} onChange={(event) => setLocation(event.target.value)} onKeyDown={(event) => event.key === "Enter" && searchJobs()} placeholder="Country, city or remote" aria-label="Country, city or remote" />
              <button className="primary-button" onClick={searchJobs}>Search jobs</button>
              <button className="ai-search-button" onClick={searchWithAI} disabled={aiLoading}>{aiLoading ? "Understanding…" : "AI search"}</button>
            </div>
          </section>
          {aiMessage && <p className="ai-search-message" role="status">{aiMessage}</p>}

          {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss message">×</button></div>}

          <div className="section-heading">
            <h2>Latest opportunities</h2>
            <Link className="text-link" href="/employer/jobs/new">Post a vacancy</Link>
          </div>
          <div className="filter-row" aria-label="Job filters">
            {["For you", "Remote", "Full-time", "Internship"].map((item) => (
              <button key={item} className={`filter-chip ${filter === item ? "selected" : ""}`} onClick={() => { setFilter(item); setAiFilters(null); setAiMessage(""); }}>{item}</button>
            ))}
          </div>
          <div className="job-list" style={{ marginTop: 14 }}>
            {loading ? <div className="panel muted">Loading published jobs…</div> :
              jobs.length ? jobs.map((job) => (
                <article className="job-card" key={job.id}>
                  <div className="company-logo">{job.company_name.slice(0, 1).toUpperCase()}</div>
                  <div className="job-content">
                    <Link className="job-title-link" href={`/jobs/${job.id}`}><h3 className="job-title">{job.title}</h3></Link>
                    <p className="company-name">{job.company_name}</p>
                    <div className="job-meta">
                      <span><MapPin size={12} />{job.location || "Location not specified"}</span>
                      <span><Wallet size={12} />{salaryLabel(job)}</span>
                      <span>{job.workplace_type}</span>
                      <span>{job.employment_type}</span>
                      <span>{postedLabel(job.published_at)}</span>
                    </div>
                    {job.description && <p className="muted" style={{ fontSize: 14, lineHeight: 1.55, margin: "12px 0 0" }}>{job.description.slice(0, 220)}{job.description.length > 220 ? "…" : ""}</p>}
                    {!!job.skills?.length && <div className="job-tags">{job.skills.map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div>}
                  </div>
                  <button className="save-button" aria-label={saved.includes(job.id) ? "Remove saved job" : "Save job"} aria-pressed={saved.includes(job.id)} onClick={() => toggleSaved(job.id)}>
                    <Bookmark size={18} fill={saved.includes(job.id) ? "currentColor" : "none"} />
                  </button>
                </article>
              )) : <div className="panel"><strong>No published jobs yet</strong><p className="muted small">When employers publish vacancies, they will appear here. You can also help grow WORKLY by inviting companies to post.</p><Link className="text-link" href="/employer/jobs/new">Publish the first vacancy</Link></div>}
          </div>

          <div className="section-heading"><h2>Build your professional presence</h2></div>
          <div className="panel">
            <strong style={{ fontSize: 16 }}>Your profile is your story.</strong>
            <p className="muted small">Add your skills, experience and projects so opportunities can find you.</p>
            <Link className="text-link" href="/onboarding">Complete your profile</Link>
          </div>
        </section>

        <aside className="right-rail">
          <div className="panel">
            <h2 className="panel-title">Your activity</h2>
            <div className="stat-row"><span>Saved jobs</span><strong>{saved.length}</strong></div>
            <div className="stat-row"><span>Published vacancies</span><strong>{jobs.length}</strong></div>
          </div>
          <div className="panel">
            <h2 className="panel-title">For employers</h2>
            <div className="opportunity-item"><strong>Reach global talent</strong><span>Publish a role and connect with professionals.</span></div>
            <Link className="text-link" href="/employer/jobs/new">Post a job</Link>
          </div>
          <p className="footer-note">About · Community guidelines · Privacy · Terms<br />© 2027 WORKLY</p>
        </aside>
      </div>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {[{ label: "Home", icon: Home, href: "/" }, { label: "Jobs", icon: BriefcaseBusiness, href: "/#jobs" }, { label: "Career", icon: BriefcaseBusiness, href: "/career" }, { label: "Post", icon: Plus, href: "/employer/jobs/new" }, { label: "Profile", icon: CircleUserRound, href: "/onboarding" }].map(({ label, icon: Icon, href }, index) => (
          <Link key={label} href={href} className={index === 0 ? "active" : ""}><Icon size={18} strokeWidth={1.8} />{label}</Link>
        ))}
      </nav>
    </main>
  );
}
