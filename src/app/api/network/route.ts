import { neon } from "@neondatabase/serverless";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { data: session } = await getAuth().getSession();
    if (!session?.user) return Response.json({ error: "Please sign in to explore professionals." }, { status: 401 });
    const { env } = getCloudflareContext();
    const url = (env as Record<string, string | undefined>).DATABASE_URL;
    if (!url) return Response.json({ error: "Network is unavailable." }, { status: 503 });
    const sql = neon(url);
    const query = new URL(request.url).searchParams.get("q")?.trim().slice(0, 80) || "";
    const people = await sql`
      SELECT u.id, u.name, COALESCE(p.avatar_url, u.image) AS image, p.username, p.headline, p.bio, p.location, p.account_type,
        EXISTS(SELECT 1 FROM public.profile_follows f WHERE f.follower_user_id = ${session.user.id} AND f.followed_user_id = u.id) AS is_following
      FROM public.profiles p
      JOIN neon_auth."user" u ON u.id = p.user_id
      WHERE u.id <> ${session.user.id}
        AND p.profile_visibility = 'public'
        AND (
          ${query} = '' OR
          COALESCE(u.name,'') ILIKE ${'%' + query + '%'} OR
          COALESCE(p.headline,'') ILIKE ${'%' + query + '%'} OR
          COALESCE(p.location,'') ILIKE ${'%' + query + '%'} OR
          COALESCE(p.bio,'') ILIKE ${'%' + query + '%'}
        )
      ORDER BY p.updated_at DESC
      LIMIT 40
    `;
    return Response.json({ people });
  } catch {
    return Response.json({ error: "We couldn't load professionals." }, { status: 500 });
  }
}
