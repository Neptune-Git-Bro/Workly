"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, BriefcaseBusiness, Users, LayoutDashboard, Bot, UserRound, PlusCircle, LogIn } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

type Account = { id: string; name: string; image: string | null; accountType: string } | null;

const links = [
  { label: "Find jobs", href: "/", icon: BriefcaseBusiness },
  { label: "Network", href: "/network", icon: Users },
  { label: "My career", href: "/career", icon: LayoutDashboard },
  { label: "AI assistant", href: "/career/assistant", icon: Bot },
];

export function AppNavigation() {
  const pathname = usePathname();
  const [account, setAccount] = useState<Account>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/profile", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json().catch(() => ({}));
        if (active && data.user) setAccount({
          id: data.user.id,
          name: data.user.name || "My profile",
          image: data.profile?.avatar_url || data.user.image || null,
          accountType: data.profile?.account_type || "job-seeker",
        });
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  return (
    <header className="workly-app-nav">
      <Link href="/" className="workly-nav-brand" aria-label="WORKLY home">
        <img src="/workly-logo.jpg" alt="WORKLY" />
        <span>WORKLY</span>
      </Link>
      <nav className="workly-nav-links" aria-label="Main navigation">
        {links.map(({ label, href }) => (
          <Link key={href} href={href} className={isActive(href) ? "active" : ""} aria-current={isActive(href) ? "page" : undefined}>{label}</Link>
        ))}
      </nav>
      <div className="workly-nav-actions">
        <ThemeToggle />
        {account ? (
          <Link className="workly-nav-profile" href={"/people/" + account.id} aria-label="Open your profile">
            {account.image ? <img src={account.image} alt="" /> : <span>{account.name.slice(0, 1).toUpperCase()}</span>}
            <span className="workly-nav-profile-label">Profile</span>
          </Link>
        ) : (
          <>
            <Link className="workly-nav-signin" href="/login">Sign in</Link>
            <Link className="workly-nav-join" href="/signup">Join WORKLY</Link>
          </>
        )}
        <button className="workly-nav-menu-button" type="button" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} aria-controls="workly-mobile-menu" onClick={() => setMenuOpen(value => !value)}>
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {menuOpen && (
        <nav className="workly-mobile-menu" id="workly-mobile-menu" aria-label="Mobile navigation">
          {links.map(({ label, href, icon: Icon }) => (
            <Link key={href} href={href} className={isActive(href) ? "active" : ""}><Icon size={19} /><span>{label}</span></Link>
          ))}
          <div className="workly-mobile-menu-divider" />
          {account ? (
            <>
              <Link href={"/people/" + account.id}><UserRound size={19} /><span>My profile</span></Link>
              <Link href="/onboarding"><LayoutDashboard size={19} /><span>Edit profile</span></Link>
              {account.accountType === "employer" && <Link href="/employer/dashboard"><BriefcaseBusiness size={19} /><span>Employer dashboard</span></Link>}
              <Link href="/employer/jobs/new"><PlusCircle size={19} /><span>Post a job</span></Link>
            </>
          ) : (
            <>
              <Link href="/login"><LogIn size={19} /><span>Sign in</span></Link>
              <Link href="/signup"><UserRound size={19} /><span>Create account</span></Link>
            </>
          )}
        </nav>
      )}
    </header>
  );
}
