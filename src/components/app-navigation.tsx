"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { Menu, X, BriefcaseBusiness, Users, LayoutDashboard, Bot, UserRound, PlusCircle, LogIn, Home, Bookmark, Settings2, LogOut, Bell } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

type Account = { id: string; name: string; image: string | null; accountType: string } | null;
const links = [
  { label: "Home", href: "/", icon: Home },
  { label: "Jobs", href: "/#jobs", icon: BriefcaseBusiness },
  { label: "Network", href: "/network", icon: Users },
  { label: "My career", href: "/career", icon: LayoutDashboard },
];

export function AppNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const [account, setAccount] = useState<Account>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await authClient.signOut();
      setAccount(null);
      setMenuOpen(false);
      router.replace("/");
      router.refresh();
    } catch {
      setSigningOut(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/profile", { cache: "no-store" }).then(async response => {
      if (!response.ok) return;
      const data = await response.json().catch(() => ({}));
      if (active && data.user) setAccount({
        id: data.user.id, name: data.user.name || "My profile",
        image: data.profile?.avatar_url || data.user.image || null,
        accountType: data.profile?.account_type || "job-seeker",
      });
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  useEffect(() => {
    if (!account) { setUnreadCount(0); return; }
    let active = true;
    const load = () => fetch("/api/notifications", { cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (active && data) setUnreadCount(Number(data.unreadCount) || 0); })
      .catch(() => {});
    load();
    const interval = window.setInterval(load, 60000);
    return () => { active = false; window.clearInterval(interval); };
  }, [account]);
  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/#jobs") return pathname === "/" && typeof window !== "undefined" && window.location.hash === "#jobs";
    return pathname === href || pathname.startsWith(href + "/");
  };
  const profileActive = pathname === "/profile" || pathname.startsWith("/people/");
  const profileHref = "/profile";

  return (
    <>
      <header className="workly-app-nav">
        <Link href="/" className="workly-nav-brand" aria-label="WORKLY home">
          <img src="/workly-logo.jpg" alt="" /><span>WORKLY</span>
        </Link>
        <nav className="workly-nav-links" aria-label="Main navigation">
          {links.map(({ label, href }) => (
            <Link key={href} href={href} className={isActive(href) ? "active" : ""} aria-current={isActive(href) ? "page" : undefined}>{label}</Link>
          ))}
        </nav>
        <div className="workly-nav-actions">
          {account ? <>
            <Link className={"workly-nav-notifications" + (pathname === "/notifications" ? " active" : "")} href="/notifications" aria-label={unreadCount ? "Notifications, " + unreadCount + " unread" : "Notifications"}>
              <Bell size={19}/>{unreadCount > 0 && <span className="workly-notification-count">{unreadCount > 99 ? "99+" : unreadCount}</span>}
            </Link>
            <Link className={"workly-nav-profile" + (profileActive ? " active" : "")} href={profileHref} aria-label="Open your profile">
              {account.image ? <img src={account.image} alt="" /> : <span>{account.name.slice(0,1).toUpperCase()}</span>}
              <span className="workly-nav-profile-label">Profile</span>
            </Link>
          </> : <>
            <Link className="workly-nav-signin" href="/login">Sign in</Link>
            <Link className="workly-nav-join" href="/signup">Join WORKLY</Link>
          </>}
          <div className="workly-nav-theme"><span>Theme</span><ThemeToggle /></div>
          <button className="workly-nav-menu-button" type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="workly-mobile-menu" onClick={() => setMenuOpen(value => !value)}>
            {menuOpen ? <X size={21}/> : <Menu size={21}/>}
          </button>
        </div>
        {menuOpen && <nav className="workly-mobile-menu" id="workly-mobile-menu" aria-label="More navigation">
          {account ? <>
            <Link href={profileHref}><UserRound size={18}/><span>My profile</span></Link>
            <Link href="/notifications"><Bell size={18}/><span>Notifications {unreadCount > 0 ? "(" + unreadCount + ")" : ""}</span></Link>
            <Link href="/onboarding"><Settings2 size={18}/><span>Edit profile</span></Link>
            <Link href="/career/assistant"><Bot size={18}/><span>WORKLY AI assistant</span></Link>
            <Link href="/career#saved"><Bookmark size={18}/><span>Saved jobs</span></Link>
            {account.accountType === "employer" && <Link href="/employer/dashboard"><BriefcaseBusiness size={18}/><span>Employer dashboard</span></Link>}
            <Link href="/employer/jobs/new"><PlusCircle size={18}/><span>Post a job</span></Link>
            <button className="workly-signout-button" type="button" onClick={handleSignOut} disabled={signingOut}><LogOut size={18}/><span>{signingOut ? "Signing out…" : "Sign out"}</span></button>
          </> : <>
            <Link href="/career/assistant"><Bot size={18}/><span>WORKLY AI assistant</span></Link>
            <Link href="/login"><LogIn size={18}/><span>Sign in</span></Link>
            <Link href="/signup"><UserRound size={18}/><span>Create account</span></Link>
          </>}
          <div className="workly-mobile-theme"><span>Appearance</span><ThemeToggle/></div>
        </nav>}
      </header>
      <nav className="workly-mobile-bottom-nav" aria-label="Primary navigation">
        {[
          { label: "Home", href: "/", icon: Home },
          { label: "Jobs", href: "/#jobs", icon: BriefcaseBusiness },
          { label: "Network", href: "/network", icon: Users },
          { label: "Career", href: "/career", icon: LayoutDashboard },
          { label: "Profile", href: profileHref, icon: UserRound },
        ].map(({label,href,icon:Icon}) => {
          const active = href === "/" ? pathname === "/" : href === "/#jobs" ? false : href === profileHref ? profileActive : pathname === href || pathname.startsWith(href + "/");
          return <Link key={label} href={href} className={active ? "active" : ""} aria-current={active ? "page" : undefined}><Icon size={19}/><span>{label}</span></Link>;
        })}
      </nav>
    </>
  );
}
