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
    if (profile?.account_type !== "job-seeker") return Response.json({ error: "A job seeker account is required." }, { status: 403 });
    const applications = await sql`
      SELECT a.id, a.status, a.cover_letter, a.resume_url, a.created_at, a.updated_at,
             j.id AS job_id, j.title AS job_title, j.company_name, j.location,
             j.workplace_type, j.employment_type, j.status AS job_status
      FROM public.job_applications a
      JOIN public.job_posts j ON j.id = a.job_id
      WHERE a.applicant_user_id = ${session.user.id}
      ORDER BY a.created_at DESC
      LIMIT 100
    `;
    return Response.json({ applications });
  } catch {
    return Response.json({ error: "We couldn't load your applications." }, { status: 500 });
  }
}
