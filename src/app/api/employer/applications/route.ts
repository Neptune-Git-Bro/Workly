import { neon } from "@neondatabase/serverless";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function employerContext() {
  const { data: session } = await getAuth().getSession();
  if (!session?.user) return { response: Response.json({ error: "Please sign in." }, { status: 401 }) };
  const { env } = getCloudflareContext();
  const url = (env as Record<string, string | undefined>).DATABASE_URL;
  if (!url) throw new Error("Database is not configured.");
  const sql = neon(url);
  const [profile] = await sql`SELECT account_type FROM public.profiles WHERE user_id = ${session.user.id} LIMIT 1`;
  if (profile?.account_type !== "employer") return { response: Response.json({ error: "An employer account is required." }, { status: 403 }) };
  return { sql, userId: session.user.id };
}

export async function GET(request: Request) {
  try {
    const context = await employerContext();
    if ("response" in context) return context.response;
    const jobId = new URL(request.url).searchParams.get("jobId");
    const applications = await context.sql`
      SELECT a.id, a.job_id, a.cover_letter, a.resume_url, a.status, a.created_at,
             u."name" AS applicant_name, u.email AS applicant_email,
             p.headline AS applicant_headline, p.location AS applicant_location,
             j.title AS job_title
      FROM public.job_applications a
      JOIN public.job_posts j ON j.id = a.job_id
      JOIN neon_auth."user" u ON u.id = a.applicant_user_id
      LEFT JOIN public.profiles p ON p.user_id = a.applicant_user_id
      WHERE j.employer_user_id = ${context.userId}
        AND (${jobId || ""} = '' OR j.id::text = ${jobId || ""})
      ORDER BY a.created_at DESC
      LIMIT 200
    `;
    return Response.json({ applications });
  } catch {
    return Response.json({ error: "We couldn't load applications." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const context = await employerContext();
    if ("response" in context) return context.response;
    const body = await request.json().catch(() => ({}));
    const applicationId = typeof body.applicationId === "string" ? body.applicationId : "";
    const status = ["reviewing", "shortlisted", "rejected", "hired"].includes(body.status) ? body.status : "";
    if (!applicationId || !status) return Response.json({ error: "Choose a valid application and status." }, { status: 400 });
    const rows = await context.sql`
      UPDATE public.job_applications a
      SET status = ${status}, updated_at = now()
      FROM public.job_posts j
      WHERE a.id = ${applicationId}
        AND j.id = a.job_id
        AND j.employer_user_id = ${context.userId}
      RETURNING a.id, a.status
    `;
    if (!rows.length) return Response.json({ error: "Application not found." }, { status: 404 });
    return Response.json({ application: rows[0] });
  } catch {
    return Response.json({ error: "We couldn't update this application." }, { status: 500 });
  }
}
