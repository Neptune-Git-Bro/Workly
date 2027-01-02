import Link from "next/link";

export function AuthShell({ children, title, description }: { children: React.ReactNode; title: string; description: string }) {
  return (
    <main className="auth-page">
      <header className="auth-top">
        <Link href="/" className="auth-brand" aria-label="WORKLY home">
          <img src="/workly-logo.jpg" alt="WORKLY" />
        </Link>
      </header>
      <div className="auth-layout">
        <section className="auth-intro">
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
