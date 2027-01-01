import { neon } from "@neondatabase/serverless";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getContext() {
  const { data: session } = await getAuth().getSession();
  if (!session?.user) return { response: Response.json({ error: "Please sign in to interact with posts." }, { status: 401 }) };
  const { env } = getCloudflareContext();
  const url = (env as Record<string, string | undefined>).DATABASE_URL;
  if (!url) return { response: Response.json({ error: "Community is unavailable right now." }, { status: 503 }) };
  return { user: session.user, sql: neon(url) };
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await getContext();
    if ("response" in ctx) return ctx.response;
    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "Post not found." }, { status: 404 });
    const comments = await ctx.sql`
      SELECT c.id, c.content, c.created_at, c.user_id, u.name AS author_name,
        COALESCE(pr.avatar_url, u.image) AS author_image, pr.headline AS author_headline
      FROM public.career_post_comments c
      JOIN neon_auth."user" u ON u.id = c.user_id
      LEFT JOIN public.profiles pr ON pr.user_id = c.user_id
      WHERE c.post_id = ${id}
      ORDER BY c.created_at ASC
      LIMIT 100
    `;
    return Response.json({ comments });
  } catch {
    return Response.json({ error: "We couldn't load comments." }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await getContext();
    if ("response" in ctx) return ctx.response;
    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "Post not found." }, { status: 404 });
    const body = await request.json().catch(() => ({}));
    if (body.action === "like") {
      const [like] = await ctx.sql`
        INSERT INTO public.career_post_likes (post_id, user_id)
        VALUES (${id}, ${ctx.user.id})
        ON CONFLICT (post_id, user_id) DO NOTHING
        RETURNING id
      `;
      if (like) {
        const [post] = await ctx.sql`SELECT user_id FROM public.career_posts WHERE id = ${id} LIMIT 1`;
        if (post && post.user_id !== ctx.user.id) await ctx.sql`INSERT INTO public.notifications (recipient_user_id, actor_user_id, type, entity_id) VALUES (${post.user_id}, ${ctx.user.id}, 'post_like', ${id})`;
      }
      return Response.json({ liked: true, changed: Boolean(like) });
    }
    if (body.action === "comment") {
      const content = typeof body.content === "string" ? body.content.trim() : "";
      if (!content || content.length > 1000) return Response.json({ error: "Comments must be between 1 and 1,000 characters." }, { status: 400 });
      const [comment] = await ctx.sql`
        INSERT INTO public.career_post_comments (post_id, user_id, content)
        SELECT p.id, ${ctx.user.id}, ${content}
        FROM public.career_posts p
        WHERE p.id = ${id}
        RETURNING id, post_id, user_id, content, created_at
      `;
      if (!comment) return Response.json({ error: "Post not found." }, { status: 404 });
      const [post] = await ctx.sql`SELECT user_id FROM public.career_posts WHERE id = ${id} LIMIT 1`;
      if (post && post.user_id !== ctx.user.id) await ctx.sql`INSERT INTO public.notifications (recipient_user_id, actor_user_id, type, entity_id) VALUES (${post.user_id}, ${ctx.user.id}, 'post_comment', ${id})`;
      return Response.json({ comment: { ...comment, author_name: ctx.user.name, author_image: ctx.user.image, author_headline: null } }, { status: 201 });
    }
    return Response.json({ error: "Unsupported action." }, { status: 400 });
  } catch {
    return Response.json({ error: "We couldn't save that interaction." }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await getContext();
    if ("response" in ctx) return ctx.response;
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    if (body.action === "like") {
      await ctx.sql`DELETE FROM public.career_post_likes WHERE post_id = ${id} AND user_id = ${ctx.user.id}`;
      return Response.json({ liked: false });
    }
    if (body.action === "comment" && typeof body.commentId === "string") {
      const [deleted] = await ctx.sql`DELETE FROM public.career_post_comments WHERE id = ${body.commentId} AND post_id = ${id} AND user_id = ${ctx.user.id} RETURNING id`;
      if (!deleted) return Response.json({ error: "You can only delete your own comments." }, { status: 403 });
      return Response.json({ deleted: true });
    }
    return Response.json({ error: "Unsupported action." }, { status: 400 });
  } catch {
    return Response.json({ error: "We couldn't remove that interaction." }, { status: 500 });
  }
}
