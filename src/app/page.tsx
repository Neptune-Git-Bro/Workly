"use client";

import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, Users, Bot, UserRound, Globe2 } from "lucide-react";

export default function HomePage() {
  return (
    <main className="app-shell">
      <div className="workspace" style={{ display: "block", maxWidth: 1120 }}>
        <section className="panel" style={{ padding: "clamp(28px, 6vw, 68px)", marginTop: 18 }}>
          <div className="eyebrow">WORKLY · PROFESSIONAL NETWORK</div>
          <h1 className="page-title" style={{ fontSize: "clamp(36px, 6vw, 64px)", maxWidth: 760, lineHeight: 1.05, marginTop: 14 }}>
            Your next opportunity starts with a connection.
          </h1>
          <p className="muted" style={{ fontSize: 18, lineHeight: 1.7, maxWidth: 650, marginTop: 18 }}>
            Find work, meet professionals and build a career profile that helps the right opportunities find you.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 28 }}>
            <Link className="primary-button" href="/jobs">Explore jobs <ArrowRight size={16} /></Link>
            <Link className="secondary-button" href="/network">Explore the network</Link>
          </div>
        </section>

        <section style={{ marginTop: 34 }}>
          <div className="section-heading"><h2>Everything you need to move forward</h2></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16 }}>
            <Link href="/jobs" className="panel" style={{ textDecoration: "none", color: "inherit", padding: 22 }}>
              <BriefcaseBusiness size={23} />
              <h3 style={{ marginTop: 16 }}>Find opportunities</h3>
              <p className="muted small">Search jobs by role, skill, company, location and work type.</p>
              <span className="text-link">Browse jobs <ArrowRight size={14} /></span>
            </Link>
            <Link href="/network" className="panel" style={{ textDecoration: "none", color: "inherit", padding: 22 }}>
              <Users size={23} />
              <h3 style={{ marginTop: 16 }}>Build your network</h3>
              <p className="muted small">Connect with professionals, share updates and discover people in your field.</p>
              <span className="text-link">Visit network <ArrowRight size={14} /></span>
            </Link>
            <Link href="/career/assistant" className="panel" style={{ textDecoration: "none", color: "inherit", padding: 22 }}>
              <Bot size={23} />
              <h3 style={{ marginTop: 16 }}>Get career support</h3>
              <p className="muted small">Get help with job searches, applications, CVs and career decisions.</p>
              <span className="text-link">Open WORKLY AI <ArrowRight size={14} /></span>
            </Link>
          </div>
        </section>

        <section className="panel" style={{ marginTop: 28, padding: 24, display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 18 }}>
          <div>
            <h2 style={{ margin: 0 }}>Make your professional profile count.</h2>
            <p className="muted small" style={{ marginTop: 8 }}>Show your skills, experience and education in one place.</p>
          </div>
          <Link className="primary-button" href="/profile">View your profile <UserRound size={16} /></Link>
        </section>
        <p className="footer-note" style={{ marginTop: 24 }}><Globe2 size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: 6 }} />WORKLY connects talent and opportunity worldwide.</p>
      </div>
    </main>
  );
}
