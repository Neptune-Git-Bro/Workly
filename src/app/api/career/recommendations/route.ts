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
    if (!url) return Response.json({ error: "Recommendations are unavailable." }, { status: 503 });
    const sql = neon(url);
    const [profile] = await sql`
      SELECT account_type, headline, bio, location FROM public.profiles
      WHERE user_id = ${session.user.id} LIMIT 1
    `;
    if (profile?.account_type !== "job-seeker") return Response.json({ error: "A job seeker account is required." }, { status: 403 });
    const jobs = await sql`
      SELECT id, title, company_name, description, location, workplace_type, employment_type,
             salary_min, salary_max, salary_currency, skills, published_at
      FROM public.job_posts WHERE status = 'published'
      ORDER BY published_at DESC NULLS LAST LIMIT 60
    `;
    const terms = [profile.headline, profile.bio].filter(Boolean).join(" ").toLowerCase()
      .split(/[^a-z0-9+#.]+/).filter((word: string) => word.length > 2);
    const location = String(profile.location || "").toLowerCase().trim();
    const ranked = jobs.map((job: any) => {
      const haystack = [job.title, job.company_name, job.description, ...(job.skills || [])].join(" ").toLowerCase();
      const matches = terms.filter((term: string) => haystack.includes(term)).length;
      const locationMatch = location && String(job.location || "").toLowerCase().includes(location) ? 2 : 0;
      const remoteMatch = /remote|anywhere|worldwide/i.test(String(job.location || "") + " " + job.workplace_type) ? 1 : 0;
      return { ...job, match_score: matches + locationMatch + remoteMatch };
    }).sort((a: any, b: any) => b.match_score - a.match_score || new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime()).slice(0, 6);
    return Response.json({ jobs: ranked, personalised: terms.length > 0 || Boolean(location) });
  } catch {
    return Response.json({ error: "We couldn't load job recommendations." }, { status: 500 });
  }
}
