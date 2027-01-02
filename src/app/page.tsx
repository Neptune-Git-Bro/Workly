"use client";

import Link from "next/link";
import { BriefcaseBusiness, Users } from "lucide-react";

export default function HomePage() {
  return (
    <main className="app-shell">
      <div className="workspace" style={{ display: "block", maxWidth: 1040 }}>
        <section className="panel" style={{ padding: "clamp(24px, 4vw, 40px)", marginTop: 18 }}>
          <div className="eyebrow">WORKLY</div>
          <h1 className="page-title" style={{ marginTop: 10 }}>Welcome to WORKLY.</h1>
          <p className="muted" style={{ fontSize: 16, lineHeight: 1.6, maxWidth: 560, marginTop: 10 }}>
            Find opportunities and connect with professionals.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 22 }}>
            <Link className="primary-button" href="/jobs"><BriefcaseBusiness size={17} /> Browse jobs</Link>
            <Link className="secondary-button" href="/network"><Users size={17} /> Visit network</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
