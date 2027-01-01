import { neon } from "@neondatabase/serverless";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { data: session } = await getAuth().getSession();
    if (!session?.user) return Response.json({ error: "Sign in to apply for this job." }, { status: 401 });
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const coverLetter = typeof body.coverLetter === "string" ? body.coverLetter.trim().slice(0, 5000) : "";
    const resumeUrl = typeof body.resumeUrl === "string" ? body.resumeUrl.trim().slice(0, 500) : "";
    if (coverLetter.length < 40) return Response.json({ error: "Your cover letter must be at least 40 characters." }, { status: 400 });
    if (resumeUrl && !/^https:\/\//i.test(resumeUrl)) return Response.json({ error: "Resume link must start with https://." }, { status: 400 });

    const { env } = getCloudflareContext();
    const databaseUrl = (env as Record<string, string | undefined>).DATABASE_URL;
    if (!databaseUrl) throw new Error("Database is not configured.");
    const sql = neon(databaseUrl);
    const [job] = await sql`SELECT employer_user_id FROM public.job_posts WHERE id = ${id} AND status = 'published' LIMIT 1`;
    if (!job) return Response.json({ error: "This job is no longer accepting applications." }, { status: 404 });
    if (job.employer_user_id === session.user.id) return Response.json({ error: "You cannot apply to your own vacancy." }, { status: 400 });
    const [profile] = await sql`SELECT account_type FROM public.profiles WHERE user_id = ${session.user.id} LIMIT 1`;
    if (profile?.account_type !== "job-seeker") return Response.json({ error: "Only job seeker accounts can apply." }, { status: 403 });

    const rows = await sql`
      INSERT INTO public.job_applications (job_id, applicant_user_id, cover_letter, resume_url)
      VALUES (${id}, ${session.user.id}, ${coverLetter}, ${resumeUrl || null})
      ON CONFLICT (job_id, applicant_user_id) DO NOTHING
      RETURNING id
    `;
    if (!rows.length) return Response.json({ error: "You have already applied for this job." }, { status: 409 });
    return Response.json({ application: rows[0] }, { status: 201 });
  } catch {
    return Response.json({ error: "We couldn't submit your application. Please try again." }, { status: 500 });
  }
}
