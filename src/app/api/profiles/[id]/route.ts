import { neon } from "@neondatabase/serverless";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { data: session } = await getAuth().getSession();
    if (!session?.user) return Response.json({ error: "Sign in to view professional profiles." }, { status: 401 });
    const { id } = await params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      return Response.json({ error: "This profile could not be found." }, { status: 404 });
    }
    const env = getCloudflareContext().env as Record<string, string | undefined>;
    if (!env.DATABASE_URL) return Response.json({ error: "Profiles are unavailable right now." }, { status: 503 });
    const sql = neon(env.DATABASE_URL);
    const [profile] = await sql`
      SELECT u.id, u.name, COALESCE(p.avatar_url, u.image) AS image, 
        p.account_type, p.username, p.headline, p.bio, p.location, p.website_url, p.profile_visibility,
        (SELECT COUNT(*)::int FROM public.profile_follows f WHERE f.followed_user_id = u.id) AS followers_count,
        (SELECT COUNT(*)::int FROM public.profile_follows f WHERE f.follower_user_id = u.id) AS following_count,
        EXISTS(SELECT 1 FROM public.profile_follows f WHERE f.follower_user_id = ${session.user.id} AND f.followed_user_id = u.id) AS is_following
      FROM public.profiles p
      JOIN neon_auth."user" u ON u.id = p.user_id
      WHERE u.id = ${id}
      LIMIT 1
    `;
    if (!profile || (profile.profile_visibility === "private" && profile.id !== session.user.id)) {
      return Response.json({ error: "This profile is private or no longer available." }, { status: 404 });
    }
    const [skills, experience, education] = await Promise.all([
      sql`SELECT id, name FROM public.profile_skills WHERE user_id = ${id} ORDER BY sort_order, created_at`,
      sql`SELECT id, job_title, company, location, employment_type, start_date, end_date, is_current, description FROM public.profile_experience WHERE user_id = ${id} ORDER BY sort_order, start_date DESC NULLS LAST, created_at DESC`,
      sql`SELECT id, institution, qualification, field_of_study, start_year, end_year, description FROM public.profile_education WHERE user_id = ${id} ORDER BY sort_order, start_year DESC NULLS LAST, created_at DESC`
    ]);
    const posts = await sql`
      SELECT id, content, created_at
      FROM public.career_posts
      WHERE user_id = ${id}
      ORDER BY created_at DESC
      LIMIT 30
    `;
    return Response.json({ profile, posts, skills, experience, education, viewerId: session.user.id });
  } catch {
    return Response.json({ error: "We couldn't load this profile. Please try again." }, { status: 500 });
  }
}
