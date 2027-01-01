import { neon } from "@neondatabase/serverless";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function database() {
  const { env } = getCloudflareContext();
  const url = (env as Record<string, string | undefined>).DATABASE_URL;
  if (!url) throw new Error("Database is not configured.");
  return neon(url);
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const sql = await database();
    const [job] = await sql`
      SELECT id, employer_user_id, company_name, title, description, location,
             workplace_type, employment_type, salary_min, salary_max,
             salary_currency, skills, published_at, status
      FROM public.job_posts WHERE id = ${id} AND status = 'published' LIMIT 1
    `;
    if (!job) return Response.json({ error: "This job is no longer available." }, { status: 404 });
    return Response.json({ job: { ...job, employer_user_id: undefined } });
  } catch {
    return Response.json({ error: "We couldn't load this job." }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { data: session } = await getAuth().getSession();
    if (!session?.user) return Response.json({ error: "Please sign in." }, { status: 401 });
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const status = body.status === "closed" ? "closed" : body.status === "published" ? "published" : "";
    if (!status) return Response.json({ error: "Invalid job status." }, { status: 400 });
    const sql = await database();
    const rows = await sql`
      UPDATE public.job_posts SET status = ${status},
        published_at = CASE WHEN ${status} = 'published' THEN COALESCE(published_at, now()) ELSE published_at END,
        updated_at = now()
      WHERE id = ${id} AND employer_user_id = ${session.user.id}
      RETURNING id, status
    `;
    if (!rows.length) return Response.json({ error: "Job not found or not yours." }, { status: 404 });
    return Response.json({ job: rows[0] });
  } catch {
    return Response.json({ error: "We couldn't update this job." }, { status: 500 });
  }
}
