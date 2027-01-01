import Link from "next/link";
import { ArrowLeft, BriefcaseBusiness } from "lucide-react";

export function AuthShell({ children, title, description }: { children: React.ReactNode; title: string; description: string }) {
  return (
    <main className="auth-page">
      <div className="auth-top">
        <Link href="/" className="auth-brand"><span className="auth-brand-mark">W</span> WORKLY</Link>
        <Link href="/" className="auth-back"><ArrowLeft size={15} /> Back to WORKLY</Link>
      </div>
      <div className="auth-layout">
        <section className="auth-intro">
          <div className="auth-intro-icon"><BriefcaseBusiness size={22} /></div>
          <p className="auth-kicker">YOUR NEXT CHAPTER STARTS HERE</p>
          <h1>Make work work for you.</h1>
          <p>Find opportunities, build meaningful professional connections and move your career forward.</p>
          <div className="auth-proof"><span /> A global space for talent and opportunity</div>
        </section>
        <section className="auth-card">
          <div className="auth-card-heading">
            <h2>{title}</h2>
            <p>{description}</p>
          </div>
          {children}
        </section>
      </div>
      <footer className="auth-footer">© 2027 WORKLY <span>·</span> Where talent meets opportunity</footer>
    </main>
  );
}
