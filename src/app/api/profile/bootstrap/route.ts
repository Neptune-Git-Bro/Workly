import { neon } from "@neondatabase/serverless";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { data: session } = await getAuth().getSession();
    if (!session?.user) {
      return Response.json({ error: "You must be signed in to create a profile." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const requestedType = body?.accountType;
    const accountType = requestedType === "employer" ? "employer" : "job-seeker";

    const { env } = getCloudflareContext();
    const databaseUrl = (env as Record<string, string | undefined>).DATABASE_URL;
    if (!databaseUrl) {
      return Response.json({ error: "Profile storage is not configured." }, { status: 503 });
    }

    const sql = neon(databaseUrl);
    const rows = await sql`
      INSERT INTO public.profiles (user_id, account_type)
      VALUES (${session.user.id}, ${accountType})
      ON CONFLICT (user_id) DO NOTHING
      RETURNING user_id, account_type
    `;

    const [profile] = rows.length
      ? rows
      : await sql`
          SELECT user_id, account_type
          FROM public.profiles
          WHERE user_id = ${session.user.id}
          LIMIT 1
        `;

    return Response.json({ profile });
  } catch {
    return Response.json({ error: "We couldn't finish setting up your profile. Please try again." }, { status: 500 });
  }
}
