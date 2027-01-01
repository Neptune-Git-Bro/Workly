import { neon } from "@neondatabase/serverless";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { data: session } = await getAuth().getSession();
    if (!session?.user) return Response.json({ error: "Please sign in to follow professionals." }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    const userId = typeof body.userId === "string" ? body.userId : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId) || userId === session.user.id) return Response.json({ error: "Choose a valid professional." }, { status: 400 });
    const { env } = getCloudflareContext();
    const url = (env as Record<string, string | undefined>).DATABASE_URL;
    if (!url) return Response.json({ error: "Network is unavailable." }, { status: 503 });
    const sql = neon(url);
    const [person] = await sql`SELECT user_id FROM public.profiles WHERE user_id = ${userId} AND profile_visibility = 'public' LIMIT 1`;
    if (!person) return Response.json({ error: "This profile is not available to follow." }, { status: 404 });
    const [follow] = await sql`INSERT INTO public.profile_follows (follower_user_id, followed_user_id) VALUES (${session.user.id}, ${userId}) ON CONFLICT DO NOTHING RETURNING follower_user_id`;
    if (follow) await sql`INSERT INTO public.notifications (recipient_user_id, actor_user_id, type) VALUES (${userId}, ${session.user.id}, 'follow')`;
    return Response.json({ following: true });
  } catch {
    return Response.json({ error: "We couldn't follow this professional." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { data: session } = await getAuth().getSession();
    if (!session?.user) return Response.json({ error: "Please sign in." }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    const userId = typeof body.userId === "string" ? body.userId : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) return Response.json({ error: "Choose a valid professional." }, { status: 400 });
    const { env } = getCloudflareContext();
    const url = (env as Record<string, string | undefined>).DATABASE_URL;
    if (!url) return Response.json({ error: "Network is unavailable." }, { status: 503 });
    const sql = neon(url);
    await sql`DELETE FROM public.profile_follows WHERE follower_user_id = ${session.user.id} AND followed_user_id = ${userId}`;
    return Response.json({ following: false });
  } catch {
    return Response.json({ error: "We couldn't update your network." }, { status: 500 });
  }
}
