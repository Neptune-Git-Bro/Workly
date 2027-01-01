"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, MessageCircle, Heart, UserRound } from "lucide-react";

type Notification = {
  id: string; type: "follow" | "post_like" | "post_comment"; entity_id: string | null;
  created_at: string; read_at: string | null; actor_id: string | null;
  actor_name: string | null; actor_image: string | null; actor_headline: string | null;
};

function copyFor(item: Notification) {
  const actor = item.actor_name || "Someone";
  if (item.type === "follow") return { title: actor, detail: "started following you", icon: UserRound, href: item.actor_id ? `/people/${item.actor_id}` : "/network" };
  if (item.type === "post_like") return { title: actor, detail: "liked your post", icon: Heart, href: "/network" };
  return { title: actor, detail: "commented on your post", icon: MessageCircle, href: "/network" };
}

export default function NotificationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/notifications", { cache: "no-store" }).then(async response => {
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) { router.replace("/login"); return; }
      if (!response.ok) throw new Error(data.error || "Unable to load notifications.");
      if (active) { setItems(data.notifications || []); setUnread(data.unreadCount || 0); }
    }).catch(e => { if (active) setError(e instanceof Error ? e.message : "Unable to load notifications."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  async function markRead(item: Notification) {
    if (item.read_at) return;
    setItems(current => current.map(row => row.id === item.id ? { ...row, read_at: new Date().toISOString() } : row));
    setUnread(value => Math.max(0, value - 1));
    const response = await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id }) });
    if (!response.ok) {
      setItems(current => current.map(row => row.id === item.id ? { ...row, read_at: null } : row));
      setUnread(value => value + 1);
    }
  }

  async function markAllRead() {
    const previous = items;
    setItems(current => current.map(row => ({ ...row, read_at: row.read_at || new Date().toISOString() })));
    setUnread(0);
    const response = await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ all: true }) });
    if (!response.ok) { setItems(previous); setUnread(previous.filter(row => !row.read_at).length); }
  }

  return <main className="notifications-page">
    <div className="notifications-heading"><div><p className="eyebrow">YOUR ACCOUNT</p><h1>Notifications</h1><p className="muted">Updates from your professional network.</p></div>{unread > 0 && <button type="button" className="notifications-mark-all" onClick={markAllRead}><CheckCheck size={16}/> Mark all as read</button>}</div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {loading ? <div className="detail-card">Loading notifications…</div> : items.length ? <div className="notifications-list">
      {items.map(item => { const copy = copyFor(item); const Icon = copy.icon; return <Link key={item.id} href={copy.href} className={"notification-item" + (!item.read_at ? " unread" : "")} onClick={() => markRead(item)}>
        <span className="notification-avatar">{item.actor_image ? <img src={item.actor_image} alt=""/> : <Icon size={20}/>}</span>
        <span className="notification-copy"><span><strong>{copy.title}</strong> {copy.detail}</span><small>{new Date(item.created_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</small></span>
        {!item.read_at && <span className="notification-unread-dot" aria-label="Unread"/>}
      </Link>; })}
    </div> : <div className="notifications-empty"><Bell size={28}/><h2>You're all caught up</h2><p className="muted">When people follow you or interact with your posts, updates will appear here.</p><Link href="/network" className="text-link">Visit your network</Link></div>}
  </main>;
}
