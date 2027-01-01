import { neon } from "@neondatabase/serverless";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getProfileContext() {
  const { data: session } = await getAuth().getSession();
  if (!session?.user) return { response: Response.json({ error: "Please sign in to continue." }, { status: 401 }) };

  const { env } = getCloudflareContext();
  const databaseUrl = (env as Record<string, string | undefined>).DATABASE_URL;
  if (!databaseUrl) return { response: Response.json({ error: "Profile storage is not configured." }, { status: 503 }) };

  return { user: session.user, sql: neon(databaseUrl) };
}

export async function GET() {
  try {
    const context = await getProfileContext();
    if ("response" in context) return context.response;

    const [profile] = await context.sql`
      SELECT account_type, username, headline, bio, location, website_url, avatar_url, profile_visibility
      FROM public.profiles
      WHERE user_id = ${context.user.id}
      LIMIT 1
    `;

    return Response.json({
      profile: profile ?? null,
      user: { id: context.user.id, name: context.user.name, email: context.user.email, image: context.user.image },
    });
  } catch {
    return Response.json({ error: "We couldn't load your profile. Please try again." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const context = await getProfileContext();
    if ("response" in context) return context.response;

    const body = await request.json().catch(() => ({}));
    const headline = typeof body.headline === "string" ? body.headline.trim().slice(0, 120) : "";
    const bio = typeof body.bio === "string" ? body.bio.trim().slice(0, 500) : "";
    const location = typeof body.location === "string" ? body.location.trim().slice(0, 100) : "";
    const websiteUrl = typeof body.websiteUrl === "string" ? body.websiteUrl.trim().slice(0, 200) : "";
    const avatarUrl = typeof body.avatarUrl === "string" ? body.avatarUrl.trim() : "";
    const profileVisibility = ["public", "members", "private"].includes(body.profileVisibility) ? body.profileVisibility : "public";

    const isInlineImage = avatarUrl.startsWith("data:image/jpeg;base64,") || avatarUrl.startsWith("data:image/png;base64,") || avatarUrl.startsWith("data:image/webp;base64,");
    const isHttpsImage = /^https:\/\//i.test(avatarUrl);
    if (avatarUrl && ((!isInlineImage && !isHttpsImage) || avatarUrl.length > 700000)) {
      return Response.json({ error: "Your profile image is invalid or too large. Please choose another image." }, { status: 400 });
    }

    if (websiteUrl && !/^https?:\/\//i.test(websiteUrl)) {
      return Response.json({ error: "Website links must start with https:// or http://." }, { status: 400 });
    }

    const [profile] = await context.sql`
      UPDATE public.profiles
      SET headline = ${headline || null},
          bio = ${bio || null},
          location = ${location || null},
          website_url = ${websiteUrl || null},
          avatar_url = ${avatarUrl},
          profile_visibility = ${profileVisibility},
          updated_at = now()
      WHERE user_id = ${context.user.id}
      RETURNING account_type, username, headline, bio, location, website_url, avatar_url, profile_visibility
    `;

    if (!profile) return Response.json({ error: "Your profile hasn't been created yet. Sign in again and retry." }, { status: 404 });
    return Response.json({ profile });
  } catch {
    return Response.json({ error: "We couldn't save your profile. Please try again." }, { status: 500 });
  }
}
