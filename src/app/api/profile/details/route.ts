import { neon } from "@neondatabase/serverless";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function context() {
  const { data: session } = await getAuth().getSession();
  if (!session?.user) return { response: Response.json({ error: "Please sign in to manage your profile." }, { status: 401 }) };
  const env = getCloudflareContext().env as Record<string, string | undefined>;
  if (!env.DATABASE_URL) return { response: Response.json({ error: "Profile storage is unavailable." }, { status: 503 }) };
  return { user: session.user, sql: neon(env.DATABASE_URL) };
}

export async function GET() {
  try {
    const ctx = await context();
    if ("response" in ctx) return ctx.response;
    const [skills, experience, education] = await Promise.all([
      ctx.sql`SELECT id, name FROM public.profile_skills WHERE user_id = ${ctx.user.id} ORDER BY sort_order, created_at`,
      ctx.sql`SELECT id, job_title, company, location, employment_type, start_date, end_date, is_current, description FROM public.profile_experience WHERE user_id = ${ctx.user.id} ORDER BY sort_order, start_date DESC NULLS LAST, created_at DESC`,
      ctx.sql`SELECT id, institution, qualification, field_of_study, start_year, end_year, description FROM public.profile_education WHERE user_id = ${ctx.user.id} ORDER BY sort_order, start_year DESC NULLS LAST, created_at DESC`
    ]);
    return Response.json({ skills, experience, education });
  } catch {
    return Response.json({ error: "We couldn't load your profile details." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await context();
    if ("response" in ctx) return ctx.response;
    const body = await request.json().catch(() => ({}));
    const type = body.type;
    if (type === "skill") {
      const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
      if (!name) return Response.json({ error: "Enter a skill first." }, { status: 400 });
      const [item] = await ctx.sql`INSERT INTO public.profile_skills (user_id, name) VALUES (${ctx.user.id}, ${name}) ON CONFLICT (user_id, lower(name)) DO NOTHING RETURNING id, name`;
      if (!item) return Response.json({ error: "That skill is already on your profile." }, { status: 409 });
      return Response.json({ item }, { status: 201 });
    }
    if (type === "experience") {
      const jobTitle = typeof body.jobTitle === "string" ? body.jobTitle.trim().slice(0, 120) : "";
      const company = typeof body.company === "string" ? body.company.trim().slice(0, 120) : "";
      const location = typeof body.location === "string" ? body.location.trim().slice(0, 100) : "";
      const employmentType = typeof body.employmentType === "string" ? body.employmentType.trim().slice(0, 40) : "";
      const startDate = typeof body.startDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.startDate) ? body.startDate : null;
      const isCurrent = body.isCurrent === true;
      const endDate = !isCurrent && typeof body.endDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.endDate) ? body.endDate : null;
      const description = typeof body.description === "string" ? body.description.trim().slice(0, 1200) : "";
      if (!jobTitle || !company) return Response.json({ error: "Job title and company are required." }, { status: 400 });
      if (startDate && endDate && endDate < startDate) return Response.json({ error: "End date cannot be earlier than start date." }, { status: 400 });
      const [item] = await ctx.sql`INSERT INTO public.profile_experience (user_id, job_title, company, location, employment_type, start_date, end_date, is_current, description) VALUES (${ctx.user.id}, ${jobTitle}, ${company || null}, ${location || null}, ${employmentType || null}, ${startDate}, ${endDate}, ${isCurrent}, ${description || null}) RETURNING id, job_title, company, location, employment_type, start_date, end_date, is_current, description`;
      return Response.json({ item }, { status: 201 });
    }
    if (type === "education") {
      const institution = typeof body.institution === "string" ? body.institution.trim().slice(0, 160) : "";
      const qualification = typeof body.qualification === "string" ? body.qualification.trim().slice(0, 120) : "";
      const field = typeof body.fieldOfStudy === "string" ? body.fieldOfStudy.trim().slice(0, 120) : "";
      const startYear = Number.isInteger(body.startYear) && body.startYear >= 1950 && body.startYear <= 2150 ? body.startYear : null;
      const endYear = Number.isInteger(body.endYear) && body.endYear >= 1950 && body.endYear <= 2150 ? body.endYear : null;
      const description = typeof body.description === "string" ? body.description.trim().slice(0, 800) : "";
      if (!institution) return Response.json({ error: "Institution is required." }, { status: 400 });
      if (startYear && endYear && endYear < startYear) return Response.json({ error: "End year cannot be earlier than start year." }, { status: 400 });
      const [item] = await ctx.sql`INSERT INTO public.profile_education (user_id, institution, qualification, field_of_study, start_year, end_year, description) VALUES (${ctx.user.id}, ${institution}, ${qualification || null}, ${field || null}, ${startYear}, ${endYear}, ${description || null}) RETURNING id, institution, qualification, field_of_study, start_year, end_year, description`;
      return Response.json({ item }, { status: 201 });
    }
    return Response.json({ error: "Choose a valid profile section." }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error && error.message.includes("profile_skills_user_name_key") ? "That skill is already on your profile." : "We couldn't save that profile detail.";
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const ctx = await context();
    if ("response" in ctx) return ctx.response;
    const url = new URL(request.url);
    const type = url.searchParams.get("type");
    const id = url.searchParams.get("id");
    if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return Response.json({ error: "Invalid item." }, { status: 400 });
    let deleted: Record<string, any>[] = [];
    if (type === "skill") deleted = await ctx.sql`DELETE FROM public.profile_skills WHERE id = ${id} AND user_id = ${ctx.user.id} RETURNING id`;
    else if (type === "experience") deleted = await ctx.sql`DELETE FROM public.profile_experience WHERE id = ${id} AND user_id = ${ctx.user.id} RETURNING id`;
    else if (type === "education") deleted = await ctx.sql`DELETE FROM public.profile_education WHERE id = ${id} AND user_id = ${ctx.user.id} RETURNING id`;
    else return Response.json({ error: "Choose a valid profile section." }, { status: 400 });
    if (!deleted.length) return Response.json({ error: "That item could not be found." }, { status: 404 });
    return Response.json({ success: true });
  } catch {
    return Response.json({ error: "We couldn't remove that profile detail." }, { status: 500 });
  }
}
