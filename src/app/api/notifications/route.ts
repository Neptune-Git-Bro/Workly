import { neon } from "@neondatabase/serverless";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function context() {
  const { data: session } = await getAuth().getSession();
  if (!session?.user) return { response: Response.json({ error: "Please sign in to view notifications." }, { status: 401 }) };
  const { env } = getCloudflareContext();
  const url = (env as Record<string, string | undefined>).DATABASE_URL;
  if (!url) return { response: Response.json({ error: "Notifications are unavailable." }, { status: 503 }) };
  return { user: session.user, sql: neon(url) };
}

export async function GET() {
  try {
    const ctx = await context();
    if ("response" in ctx) return ctx.response;
    const [notifications, count] = await Promise.all([
      ctx.sql`SELECT n.id, n.type, n.entity_id, n.created_at, n.read_at,
        u.id AS actor_id, u.name AS actor_name, COALESCE(p.avatar_url, u.image) AS actor_image,
        p.headline AS actor_headline
        FROM public.notifications n
        LEFT JOIN neon_auth."user" u ON u.id = n.actor_user_id
        LEFT JOIN public.profiles p ON p.user_id = n.actor_user_id
        WHERE n.recipient_user_id = ${ctx.user.id}
        ORDER BY n.created_at DESC LIMIT 50`,
      ctx.sql`SELECT COUNT(*)::int AS unread_count FROM public.notifications WHERE recipient_user_id = ${ctx.user.id} AND read_at IS NULL`
    ]);
    return Response.json({ notifications, unreadCount: count[0]?.unread_count ?? 0 });
  } catch {
    return Response.json({ error: "We couldn't load your notifications." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await context();
    if ("response" in ctx) return ctx.response;
    const body = await request.json().catch(() => ({}));
    if (body.all === true) {
      await ctx.sql`UPDATE public.notifications SET read_at = now() WHERE recipient_user_id = ${ctx.user.id} AND read_at IS NULL`;
      return Response.json({ updated: true });
    }
    const id = typeof body.id === "string" ? body.id : "";
    if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "Choose a valid notification." }, { status: 400 });
    await ctx.sql`UPDATE public.notifications SET read_at = now() WHERE id = ${id} AND recipient_user_id = ${ctx.user.id} AND read_at IS NULL`;
    return Response.json({ updated: true });
  } catch {
    return Response.json({ error: "We couldn't update that notification." }, { status: 500 });
  }
}
