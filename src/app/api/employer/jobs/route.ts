import { neon } from "@neondatabase/serverless";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data: session } = await getAuth().getSession();
    if (!session?.user) return Response.json({ error: "Please sign in." }, { status: 401 });
    const { env } = getCloudflareContext();
    const url = (env as Record<string, string | undefined>).DATABASE_URL;
    if (!url) throw new Error("Database is not configured.");
    const sql = neon(url);
    const [profile] = await sql`SELECT account_type FROM public.profiles WHERE user_id = ${session.user.id} LIMIT 1`;
    if (profile?.account_type !== "employer") return Response.json({ error: "An employer account is required." }, { status: 403 });
    const jobs = await sql`
      SELECT j.id, j.company_name, j.title, j.location, j.workplace_type,
             j.employment_type, j.status, j.created_at, j.published_at,
             (SELECT count(*)::int FROM public.job_applications a WHERE a.job_id = j.id) AS application_count
      FROM public.job_posts j
      WHERE j.employer_user_id = ${session.user.id}
      ORDER BY j.created_at DESC
    `;
    return Response.json({ jobs });
  } catch {
    return Response.json({ error: "We couldn't load your employer dashboard." }, { status: 500 });
  }
}
