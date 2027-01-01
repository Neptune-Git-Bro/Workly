import { neon } from "@neondatabase/serverless";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getContext() {
  const { data: session } = await getAuth().getSession();
  if (!session?.user) return { response: Response.json({ error: "Please sign in to manage saved jobs." }, { status: 401 }) };
  const { env } = getCloudflareContext();
  const url = (env as Record<string, string | undefined>).DATABASE_URL;
  if (!url) return { response: Response.json({ error: "Saved jobs are unavailable right now." }, { status: 503 }) };
  return { user: session.user, sql: neon(url) };
}

export async function GET() {
  try {
    const context = await getContext();
    if ("response" in context) return context.response;
    const jobs = await context.sql`
      SELECT j.id, j.title, j.company_name, j.location, j.workplace_type, j.employment_type,
             j.salary_min, j.salary_max, j.salary_currency, j.published_at, s.created_at AS saved_at
      FROM public.saved_jobs s
      JOIN public.job_posts j ON j.id = s.job_id
      WHERE s.user_id = ${context.user.id} AND j.status = 'published'
      ORDER BY s.created_at DESC
      LIMIT 100
    `;
    return Response.json({ jobs });
  } catch {
    return Response.json({ error: "We couldn't load your saved jobs." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const context = await getContext();
    if ("response" in context) return context.response;
    const body = await request.json().catch(() => ({}));
    const jobId = typeof body.jobId === "string" ? body.jobId : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(jobId)) {
      return Response.json({ error: "Choose a valid job to save." }, { status: 400 });
    }
    const [job] = await context.sql`SELECT id FROM public.job_posts WHERE id = ${jobId} AND status = 'published' LIMIT 1`;
    if (!job) return Response.json({ error: "This job is no longer available." }, { status: 404 });
    await context.sql`
      INSERT INTO public.saved_jobs (user_id, job_id)
      VALUES (${context.user.id}, ${jobId})
      ON CONFLICT (user_id, job_id) DO NOTHING
    `;
    return Response.json({ saved: true });
  } catch {
    return Response.json({ error: "We couldn't save this job." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const context = await getContext();
    if ("response" in context) return context.response;
    const body = await request.json().catch(() => ({}));
    const jobId = typeof body.jobId === "string" ? body.jobId : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(jobId)) {
      return Response.json({ error: "Choose a valid job to remove." }, { status: 400 });
    }
    await context.sql`DELETE FROM public.saved_jobs WHERE user_id = ${context.user.id} AND job_id = ${jobId}`;
    return Response.json({ saved: false });
  } catch {
    return Response.json({ error: "We couldn't update your saved jobs." }, { status: 500 });
  }
}
