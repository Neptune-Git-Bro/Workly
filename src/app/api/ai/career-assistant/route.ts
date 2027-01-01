import { neon } from "@neondatabase/serverless";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ChatMessage = { role: "user" | "model"; text: string };

export async function POST(request: Request) {
  try {
    const { data: session } = await getAuth().getSession();
    if (!session?.user) {
      return Response.json({ error: "Sign in to use the WORKLY career assistant." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 2000) : "";
    if (message.length < 2) {
      return Response.json({ error: "Enter a question or describe what you need help with." }, { status: 400 });
    }

    const history: ChatMessage[] = Array.isArray(body.history)
      ? body.history.slice(-8).flatMap((item: unknown) => {
          if (!item || typeof item !== "object") return [];
          const entry = item as Record<string, unknown>;
          if ((entry.role !== "user" && entry.role !== "model") || typeof entry.text !== "string") return [];
          return [{ role: entry.role, text: entry.text.slice(0, 1500) } as ChatMessage];
        })
      : [];

    const env = getCloudflareContext().env as Record<string, string | undefined>;
    const apiKey = env.GEMINI_API_KEY;
    const databaseUrl = env.DATABASE_URL;
    if (!apiKey) return Response.json({ error: "The career assistant is not configured yet. Please try again later." }, { status: 503 });
    if (!databaseUrl) return Response.json({ error: "Profile information is temporarily unavailable." }, { status: 503 });

    let profileContext = "Profile details are unavailable. Ask the user to share relevant details when needed.";
    try {
      const sql = neon(databaseUrl);
      const [profile] = await sql`
        SELECT account_type, headline, bio, location, website_url
        FROM public.profiles
        WHERE user_id = ${session.user.id}
        LIMIT 1
      `;
      if (profile) {
        profileContext = JSON.stringify({
          accountType: profile.account_type,
          headline: profile.headline,
          bio: profile.bio,
          location: profile.location,
          portfolio: profile.website_url
        });
      } else {
        profileContext = "No profile details have been added yet.";
      }
    } catch (profileError) {
      console.error("Career assistant profile context unavailable:", profileError instanceof Error ? profileError.message : "Unknown profile error");
    }

    const systemInstruction = `You are WORKLY Career Assistant, a practical and supportive career coach inside a global jobs marketplace.
Help users with: improving their professional profile, understanding job descriptions and requirements, interview preparation, CV and cover-letter wording, career planning, and workplace communication.
For CV requests, explain that you can review, rewrite, structure, and tailor CV content. If the user has not supplied their CV text or a readable attachment, ask them to paste the CV or provide its content before making specific edits. You cannot directly modify a file unless an editing or document tool is explicitly available. Offer a clean, copy-ready revised version when they provide the content.
Use clear, direct language. Give actionable steps and examples. Ask one focused follow-up question only when needed.
When editing a CV or cover letter, never invent experience, qualifications, employers, dates, achievements, or skills. Help the user describe their real experience honestly.
When explaining a job, distinguish stated requirements from your suggestions. Do not claim a job is genuine or guarantee hiring outcomes.
Do not screen, rank, score, or recommend candidates to employers. Do not make hiring decisions or infer protected traits.
Do not claim to have submitted applications, edited external profiles, or contacted employers.
Use the user's profile context only to tailor advice. If information is missing, say what would help rather than guessing.
Keep answers focused and readable. Avoid generic motivational filler.`;

    const contents = [
      ...history.map((item) => ({ role: item.role, parts: [{ text: item.text }] })),
      { role: "user", parts: [{ text: `My WORKLY profile context (may be incomplete): ${profileContext}\n\nMy request: ${message}` }] }
    ];

    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: { temperature: 0.55, maxOutputTokens: 900 }
      }),
      signal: AbortSignal.timeout(25000)
    });

    if (!response.ok) {
      const providerMessage = await response.text().catch(() => "");
      console.error("Gemini career assistant failed:", response.status, providerMessage.slice(0, 500));
      if (response.status === 429) return Response.json({ error: "The assistant is busy. Please wait a moment and try again." }, { status: 429 });
      if (response.status === 401 || response.status === 403) return Response.json({ error: "The AI service rejected its server credentials. Please contact WORKLY support." }, { status: 502 });
      return Response.json({ error: "The assistant could not answer right now. Please try again." }, { status: 502 });
    }

    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text || "")
      .join("")
      .trim();

    if (!reply) return Response.json({ error: "The assistant returned an empty answer. Please try again." }, { status: 502 });
    return Response.json({ reply });
  } catch (error) {
    console.error("Career assistant error:", error instanceof Error ? error.message : "Unknown error");
    return Response.json({ error: "The career assistant is temporarily unavailable." }, { status: 500 });
  }
}
