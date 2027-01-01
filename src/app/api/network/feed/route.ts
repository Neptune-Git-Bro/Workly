import { neon } from "@neondatabase/serverless";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function context() {
  const { data: session } = await getAuth().getSession();
  if (!session?.user) return { response: Response.json({ error: "Please sign in to join the community." }, { status: 401 }) };
  const { env } = getCloudflareContext();
  const url = (env as Record<string, string | undefined>).DATABASE_URL;
  if (!url) return { response: Response.json({ error: "Community is unavailable right now." }, { status: 503 }) };
  return { user: session.user, sql: neon(url) };
}

export async function GET() {
  try {
    const ctx = await context();
    if ("response" in ctx) return ctx.response;
    const posts = await ctx.sql`
      SELECT p.id, p.content, p.created_at, p.user_id,
        u.name AS author_name, COALESCE(pr.avatar_url, u.image) AS author_image,
        pr.headline AS author_headline, pr.location AS author_location,
        EXISTS(SELECT 1 FROM public.profile_follows f WHERE f.follower_user_id = ${ctx.user.id} AND f.followed_user_id = p.user_id) AS is_following,\n        (SELECT COUNT(*)::int FROM public.career_post_likes l WHERE l.post_id = p.id) AS likes_count,\n        (SELECT COUNT(*)::int FROM public.career_post_comments c WHERE c.post_id = p.id) AS comments_count,\n        EXISTS(SELECT 1 FROM public.career_post_likes l WHERE l.post_id = p.id AND l.user_id = ${ctx.user.id}) AS viewer_liked
      FROM public.career_posts p
      JOIN neon_auth."user" u ON u.id = p.user_id
      LEFT JOIN public.profiles pr ON pr.user_id = p.user_id
      WHERE p.user_id = ${ctx.user.id}
        OR EXISTS(SELECT 1 FROM public.profile_follows f WHERE f.follower_user_id = ${ctx.user.id} AND f.followed_user_id = p.user_id)
        OR (COALESCE(pr.profile_visibility, 'public') = 'public')
      ORDER BY p.created_at DESC
      LIMIT 60
    `;
    return Response.json({ posts, viewer: { id: ctx.user.id, name: ctx.user.name } });
  } catch {
    return Response.json({ error: "We couldn't load the community feed." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await context();
    if ("response" in ctx) return ctx.response;
    const body = await request.json().catch(() => ({}));
    const content = typeof body.content === "string" ? body.content.trim() : "";
    if (!content || content.length > 1200) return Response.json({ error: "Write an update between 1 and 1,200 characters." }, { status: 400 });
    const [post] = await ctx.sql`
      INSERT INTO public.career_posts (user_id, content)
      VALUES (${ctx.user.id}, ${content})
      RETURNING id, content, created_at, user_id
    `;
    return Response.json({ post: { ...post, author_name: ctx.user.name, author_image: ctx.user.image, author_headline: null, author_location: null, is_following: false, likes_count: 0, comments_count: 0, viewer_liked: false } }, { status: 201 });
  } catch {
    return Response.json({ error: "We couldn't publish your update. Please try again." }, { status: 500 });
  }
}
