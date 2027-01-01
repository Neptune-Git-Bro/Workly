import { neon } from "@neondatabase/serverless";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getDatabase() {
  const { env } = getCloudflareContext();
  const databaseUrl = (env as Record<string, string | undefined>).DATABASE_URL;
  if (!databaseUrl) throw new Error("Database is not configured.");
  return neon(databaseUrl);
}

export async function GET(request: Request) {
  try {
    const sql = await getDatabase();
    const params = new URL(request.url).searchParams;
    const search = (params.get("q") || "").trim().slice(0, 100);
    const location = (params.get("location") || "").trim().slice(0, 100);
    const workplace = params.get("workplace") || "";
    const employment = params.get("employment") || "";

    const jobs = await sql`
      SELECT id, company_name, title, description, location, workplace_type,
             employment_type, salary_min, salary_max, salary_currency, skills,
             published_at
      FROM public.job_posts
      WHERE status = 'published'
        AND (
          ${search} = ''
          OR title ILIKE '%' || ${search} || '%'
          OR company_name ILIKE '%' || ${search} || '%'
          OR description ILIKE '%' || ${search} || '%'
          OR EXISTS (SELECT 1 FROM unnest(skills) skill WHERE skill ILIKE '%' || ${search} || '%')
        )
        AND (${location} = '' OR COALESCE(location, '') ILIKE '%' || ${location} || '%')
        AND (${workplace} = '' OR workplace_type = ${workplace})
        AND (${employment} = '' OR employment_type = ${employment})
      ORDER BY published_at DESC NULLS LAST, created_at DESC
      LIMIT 40
    `;

    return Response.json({ jobs });
  } catch {
    return Response.json({ error: "We couldn't load jobs right now." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { data: session } = await getAuth().getSession();
    if (!session?.user) {
      return Response.json({ error: "Please sign in to publish a job." }, { status: 401 });
    }

    const sql = await getDatabase();
    const [profile] = await sql`
      SELECT account_type FROM public.profiles
      WHERE user_id = ${session.user.id} LIMIT 1
    `;
    if (profile?.account_type !== "employer") {
      return Response.json({ error: "An employer account is required to publish jobs." }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const companyName = typeof body.companyName === "string" ? body.companyName.trim().slice(0, 120) : "";
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 140) : "";
    const description = typeof body.description === "string" ? body.description.trim().slice(0, 8000) : "";
    const location = typeof body.location === "string" ? body.location.trim().slice(0, 120) : "";
    const workplaceType = ["remote", "hybrid", "onsite"].includes(body.workplaceType) ? body.workplaceType : "onsite";
    const employmentType = ["full-time", "part-time", "contract", "internship", "temporary"].includes(body.employmentType) ? body.employmentType : "full-time";
    const currency = typeof body.salaryCurrency === "string" && /^[A-Z]{3}$/.test(body.salaryCurrency) ? body.salaryCurrency : "USD";
    const salaryMin = body.salaryMin === "" || body.salaryMin == null ? null : Number(body.salaryMin);
    const salaryMax = body.salaryMax === "" || body.salaryMax == null ? null : Number(body.salaryMax);
    const skills = Array.isArray(body.skills) ? body.skills.filter((item: unknown) => typeof item === "string").slice(0, 12).map((item: string) => item.trim().slice(0, 40)).filter(Boolean) : [];

    if (!companyName || !title || description.length < 40) {
      return Response.json({ error: "Add a company name, job title and a description of at least 40 characters." }, { status: 400 });
    }
    if ((salaryMin !== null && (!Number.isFinite(salaryMin) || salaryMin < 0)) ||
        (salaryMax !== null && (!Number.isFinite(salaryMax) || salaryMax < 0)) ||
        (salaryMin !== null && salaryMax !== null && salaryMax < salaryMin)) {
      return Response.json({ error: "Check the salary range and try again." }, { status: 400 });
    }

    const [job] = await sql`
      INSERT INTO public.job_posts (
        employer_user_id, company_name, title, description, location,
        workplace_type, employment_type, salary_min, salary_max,
        salary_currency, skills, status, published_at
      ) VALUES (
        ${session.user.id}, ${companyName}, ${title}, ${description}, ${location || null},
        ${workplaceType}, ${employmentType}, ${salaryMin}, ${salaryMax},
        ${currency}, ${skills}, 'published', now()
      )
      RETURNING id, company_name, title, description, location, workplace_type,
                employment_type, salary_min, salary_max, salary_currency, skills, published_at
    `;
    return Response.json({ job }, { status: 201 });
  } catch {
    return Response.json({ error: "We couldn't publish this job. Please try again." }, { status: 500 });
  }
}
