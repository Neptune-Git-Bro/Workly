"use client";

import {
  Bell, Bookmark, BriefcaseBusiness, Building2, CheckCircle2, ChevronRight,
  Compass, Globe2, Home, MapPin, MessageCircle, Search, Settings2, Users,
  Wallet, Zap
} from "lucide-react";
import { useMemo, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";

type Job = {
  id: number;
  company: string;
  initials: string;
  role: string;
  location: string;
  type: string;
  salary: string;
  posted: string;
  tags: string[];
};

const jobs: Job[] = [
  { id: 1, company: "Northstar Labs", initials: "N", role: "Frontend Engineer", location: "Remote · Europe / Africa", type: "Full-time", salary: "$55k–$75k", posted: "2 hours ago", tags: ["React", "TypeScript", "Remote"] },
  { id: 2, company: "Linear Space", initials: "L", role: "Product Designer", location: "Remote · Worldwide", type: "Full-time", salary: "$60k–$85k", posted: "5 hours ago", tags: ["Figma", "Product design", "Remote"] },
  { id: 3, company: "Meridian Cloud", initials: "M", role: "Junior Software Developer", location: "Hybrid · London, UK", type: "Full-time", salary: "£32k–£42k", posted: "Yesterday", tags: ["JavaScript", "Node.js", "Junior"] },
  { id: 4, company: "OpenField", initials: "O", role: "Developer Relations Intern", location: "Remote · Global", type: "Internship", salary: "Paid internship", posted: "Yesterday", tags: ["Community", "GitHub", "Internship"] },
];

const navPrimary = [
  { label: "Home", icon: Home, active: true },
  { label: "Find jobs", icon: BriefcaseBusiness },
  { label: "My network", icon: Users },
  { label: "Messages", icon: MessageCircle },
  { label: "Companies", icon: Building2 },
];
const navManage = [
  { label: "My career", icon: Compass },
  { label: "Saved jobs", icon: Bookmark },
  { label: "Preferences", icon: Settings2 },
];

export default function HomePage() {
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [filter, setFilter] = useState("For you");
  const [saved, setSaved] = useState<number[]>([]);
  const [notice, setNotice] = useState("");

  const visibleJobs = useMemo(() => jobs.filter((job) => {
    const text = `${job.role} ${job.company} ${job.tags.join(" ")} ${job.location}`.toLowerCase();
    const matchesQuery = !query.trim() || text.includes(query.toLowerCase());
    const matchesLocation = !location.trim() || job.location.toLowerCase().includes(location.toLowerCase());
    const matchesFilter =
      filter === "Remote" ? job.location.toLowerCase().includes("remote") :
      filter === "Full-time" ? job.type === "Full-time" :
      filter === "Internship" ? job.type === "Internship" :
      true;
    return matchesQuery && matchesLocation && matchesFilter;
  }), [query, location, filter]);

  function toggleSaved(id: number) {
    setSaved((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function searchJobs() {
    setFilter("For you");
    setNotice(visibleJobs.length ? `Showing ${visibleJobs.length} matching opportunities.` : "No matching roles yet. Try a broader search.");
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="WORKLY home">
          <img className="brand-image" src="/workly-logo.jpg" alt="WORKLY" />
        </a>
        <label className="top-search">
          <Search size={16} />
          <input aria-label="Search WORKLY" placeholder="Search people, jobs, companies" />
        </label>
        <div className="top-actions">
          <a className="auth-nav-link" href="/login">Sign in</a>
          <a className="auth-nav-primary" href="/signup">Join WORKLY</a>
          <ThemeToggle />
          <button className="icon-button" aria-label="Notifications" onClick={() => setNotice("You're all caught up on notifications.")}><Bell size={17} /></button>
          <div className="avatar" aria-label="Guest profile">GU</div>
        </div>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <div className="sidebar-card">
            <div className="profile-mini">
              <div className="avatar">GU</div>
              <div><div className="profile-name">Welcome to WORKLY</div><div className="profile-caption">Build your professional profile</div></div>
            </div>
            <div className="nav-label">Workspace</div>
            {navPrimary.map(({ label, icon: Icon, active }) => (
              <a key={label} href="#" className={`nav-link ${active ? "active" : ""}`} onClick={(event) => { event.preventDefault(); setNotice(`${label} is part of the WORKLY workspace roadmap.`); }}>
                <Icon size={17} strokeWidth={1.8} />{label}
              </a>
            ))}
            <div className="nav-label">Your activity</div>
            {navManage.map(({ label, icon: Icon }) => (
              <a key={label} href="#" className="nav-link" onClick={(event) => { event.preventDefault(); setNotice(`${label} will be available as this workspace is built.`); }}>
                <Icon size={17} strokeWidth={1.8} />{label}
              </a>
            ))}
            <div className="footer-note">A global space for work, talent and opportunity.</div>
          </div>
        </aside>

        <section className="main-column">
          <div className="welcome">
            <div>
              <div className="eyebrow">Your professional space</div>
              <h1 className="page-title">Find your next opportunity.</h1>
              <p className="muted small">Discover meaningful work and connect with people moving your industry forward.</p>
            </div>
            <span className="small muted"><Globe2 size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: 5 }} />Built for a global community</span>
          </div>

          <section className="hero-panel">
            <h2>Make your next move count.</h2>
            <p>Explore opportunities from companies around the world.</p>
            <div className="hero-search">
              <input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => event.key === "Enter" && searchJobs()} placeholder="Job title, skill or company" aria-label="Job title, skill or company" />
              <input value={location} onChange={(event) => setLocation(event.target.value)} onKeyDown={(event) => event.key === "Enter" && searchJobs()} placeholder="Country, city or remote" aria-label="Country, city or remote" />
              <button className="primary-button" onClick={searchJobs}>Search jobs</button>
            </div>
          </section>

          {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss message">×</button></div>}

          <div className="section-heading">
            <h2>Opportunities worth exploring</h2>
            <a className="text-link" href="#" onClick={(event) => { event.preventDefault(); setNotice("The full job marketplace is coming next."); }}>Explore all jobs <ChevronRight size={14} style={{ display: "inline", verticalAlign: "middle" }} /></a>
          </div>
          <div className="filter-row" aria-label="Job filters">
            {["For you", "Remote", "Full-time", "Internship", "Recently added"].map((item) => (
              <button key={item} className={`filter-chip ${filter === item ? "selected" : ""}`} onClick={() => setFilter(item)}>{item}</button>
            ))}
          </div>
          <p className="muted" style={{ fontSize: 10, margin: "10px 0 0" }}>Illustrative preview listings. Live employer-published vacancies will be connected in the marketplace build.</p>\n          <div className="job-list">
            {visibleJobs.length ? visibleJobs.map((job) => (
              <article className="job-card" key={job.id}>
                <div className="company-logo">{job.initials}</div>
                <div className="job-content">
                  <h3 className="job-title">{job.role}</h3>
                  <p className="company-name">{job.company} <CheckCircle2 size={13} style={{ display: "inline", verticalAlign: "middle", color: "var(--success)" }} /></p>
                  <div className="job-meta">
                    <span><MapPin size={12} />{job.location}</span>
                    <span><Wallet size={12} />{job.salary}</span>
                    <span>{job.type}</span>
                    <span>{job.posted}</span>
                  </div>
                  <div className="job-tags">{job.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div>
                </div>
                <button className="save-button" aria-label={saved.includes(job.id) ? "Remove saved job" : "Save job"} aria-pressed={saved.includes(job.id)} onClick={() => toggleSaved(job.id)}>
                  <Bookmark size={18} fill={saved.includes(job.id) ? "currentColor" : "none"} />
                </button>
              </article>
            )) : <div className="panel muted small">No opportunities match those filters. Try another search.</div>}
          </div>

          <div className="section-heading"><h2>Build your professional presence</h2></div>
          <div className="panel">
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div className="company-logo"><Zap size={19} /></div>
              <div style={{ flex: 1 }}>
                <strong style={{ fontSize: 13 }}>Your profile is your story.</strong>
                <p className="muted small" style={{ margin: "5px 0 0" }}>Add your skills, experience and projects so opportunities can find you.</p>
              </div>
              <button className="filter-chip" onClick={() => setNotice("Profile creation is the next development milestone.")}>Set up profile</button>
            </div>
          </div>
        </section>

        <aside className="right-rail">
          <div className="panel">
            <h2 className="panel-title">Your career snapshot</h2>
            <div className="stat-row"><span>Saved opportunities</span><strong>{saved.length}</strong></div>
            <div className="stat-row"><span>Profile completion</span><strong>Getting started</strong></div>
            <div className="stat-row"><span>Career visibility</span><strong>Not set up</strong></div>
          </div>
          <div className="panel">
            <h2 className="panel-title">Explore globally</h2>
            <div className="opportunity-item"><strong><Globe2 size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: 6 }} />Remote opportunities</strong><span>Work across borders and time zones.</span></div>
            <div className="opportunity-item"><strong><Building2 size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: 6 }} />Discover companies</strong><span>Learn about teams and their work.</span></div>
            <div className="opportunity-item"><strong><Users size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: 6 }} />Grow your network</strong><span>Connect through shared interests.</span></div>
          </div>
          <div className="panel">
            <h2 className="panel-title">WORKLY Intelligence</h2>
            <p className="muted small" style={{ lineHeight: 1.6, margin: "0 0 12px" }}>Career guidance grounded in your skills, projects and goals.</p>
            <span className="tag">Gemini integration planned</span>
          </div>
          <p className="footer-note">About · Community guidelines · Privacy · Terms<br />© 2027 WORKLY</p>
        </aside>
      </div>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {[{ label: "Home", icon: Home }, { label: "Jobs", icon: BriefcaseBusiness }, { label: "Network", icon: Users }, { label: "Messages", icon: MessageCircle }, { label: "Companies", icon: Building2 }].map(({ label, icon: Icon }, index) => (
          <a key={label} href="#" className={index === 0 ? "active" : ""} onClick={(event) => { event.preventDefault(); if (index !== 0) setNotice(`${label} is part of the WORKLY workspace roadmap.`); }}>
            <Icon size={18} strokeWidth={1.8} />{label}
          </a>
        ))}
      </nav>
    </main>
  );
}
