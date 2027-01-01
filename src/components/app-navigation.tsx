"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

type Account = { id: string; name: string; image: string | null } | null;

const links = [
  { label: "Find jobs", href: "/" },
  { label: "My network", href: "/network" },
  { label: "My career", href: "/career" },
  { label: "Career assistant", href: "/career/assistant" },
];

export function AppNavigation() {
  const pathname = usePathname();
  const [account, setAccount] = useState<Account>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  if (pathname === "/" || pathname === "/login" || pathname === "/signup") return null;

  useEffect(() => {
    let active = true;
    fetch("/api/profile", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json().catch(() => ({}));
        if (active && data.user) setAccount({ id: data.user.id, name: data.user.name || "My profile", image: data.profile?.avatar_url || data.user.image || null });
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  return (
    <header className="workly-app-nav">
      <Link href="/" className="workly-nav-brand" aria-label="WORKLY home">
        <img src="/workly-logo.jpg" alt="WORKLY" />
      </Link>
      <nav className="workly-nav-links" aria-label="Main navigation">
        {links.map((item) => <Link key={item.href} href={item.href} className={pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/")) ? "active" : ""}>{item.label}</Link>)}
      </nav>
      <div className="workly-nav-actions">
        <ThemeToggle />
        {account ? <Link className="workly-nav-profile" href={"/people/" + account.id}>{account.image ? <img src={account.image} alt="" /> : <span>{account.name.slice(0, 1).toUpperCase()}</span>}<span>My profile</span></Link> : <><Link href="/login">Sign in</Link><Link className="workly-nav-join" href="/signup">Join WORKLY</Link></>}
      </div>
      <button className="workly-nav-menu-button" type="button" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} onClick={() => setMenuOpen(value => !value)}>{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
      {menuOpen && <nav className="workly-mobile-menu" aria-label="Mobile navigation">
        {links.map((item) => <Link key={item.href} href={item.href} className={pathname === item.href ? "active" : ""}>{item.label}</Link>)}
        {account ? <Link href={"/people/" + account.id}>My profile</Link> : <><Link href="/login">Sign in</Link><Link href="/signup">Create account</Link></>}
        <div className="workly-mobile-menu-theme"><span>Appearance</span><ThemeToggle /></div>
        <Link href="/employer/dashboard">Employer dashboard</Link>
        <Link href="/employer/jobs/new">Post a job</Link>
      </nav>}
    </header>
  );
}
