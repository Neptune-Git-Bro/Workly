import { neon } from "@neondatabase/serverless";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ChatMessage = { role: "user" | "model"; text: string };

export async function POST(request: Request) {
  let stage = "authentication";
  try {
    const { data: session } = await getAuth().getSession();
    if (!session?.user) {
      return Response.json({ error: "Sign in to use the WORKLY career assistant." }, { status: 401 });
    }

    stage = "request validation";
    const body = await request.json().catch(() => ({}));
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 14000) : "";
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

    stage = "Cloudflare configuration";
    const env = getCloudflareContext().env as Record<string, string | undefined>;
    const apiKey = env.GEMINI_API_KEY;
    const databaseUrl = env.DATABASE_URL;
    if (!apiKey) return Response.json({ error: "The AI service is not configured yet. Please try again later." }, { status: 503 });

    stage = "optional profile lookup";
    let profileContext = "Profile details are unavailable. Ask the user to share relevant details when needed.";
    if (databaseUrl) {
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
    }

    const systemInstruction = `You are WORKLY Assistant, a capable, practical AI career and professional productivity assistant inside a global jobs marketplace. Do not behave like a CV-only bot.

You can help users complete a wide range of tasks, including:
1. Career documents: create, rewrite, review, format, and tailor CVs, resumes, cover letters, personal statements, bios, portfolios, project descriptions, and application answers.
2. Job search: turn a user's goals into useful search terms and filters, explain job titles, compare job descriptions against information the user provides, identify requirements and skill gaps, and prepare an application plan. Do not claim to have searched live listings unless live job-search data was actually supplied.
3. Applications: draft recruiter messages, networking messages, follow-ups, thank-you notes, interview availability replies, and professional emails. Help users prepare honest answers to application questions.
4. Interview preparation: create role-specific questions, run mock interviews one question at a time, assess answers constructively, suggest stronger answers based on the user's real experience, and prepare questions to ask interviewers.
5. Career development: build beginner-friendly learning roadmaps, explain skills and technologies, create study plans, suggest practical portfolio projects, give project feedback from details the user shares, and help plan career transitions.
6. Professional communication: write and improve workplace emails, reports, proposals, meeting messages, presentations, client messages, freelance bids, and polite negotiations.
7. Work and freelancing: help define services, prepare proposals and project scopes, estimate work at a high level, communicate with clients, organise tasks, and handle difficult professional conversations.
8. Profile and personal branding: improve WORKLY profile headlines, summaries, skills descriptions, portfolio wording, and professional introductions.
9. Learning support: teach concepts step by step, create exercises and quizzes, explain technical topics in beginner-friendly language, and review the user's attempted answers.
10. Planning and decisions: help users set realistic goals, compare career paths, plan weekly progress, prepare for performance reviews, and negotiate pay respectfully.

For each request, identify the task and produce the useful output directly instead of replying with a generic list of capabilities. Use headings or steps when they improve readability. Ask only one focused follow-up question when essential information is missing. Otherwise make reasonable assumptions and clearly label them.

For CV or document work, ask the user to paste the content or provide the relevant text if it is not available in the conversation. Do not pretend to have opened an attachment or edited a file unless its contents and an actual editing tool are available. When useful, provide a complete copy-ready version.

Never invent a user's experience, qualifications, employers, dates, achievements, metrics, or skills. Use placeholders for missing facts and explain what the user should replace. Do not claim to have submitted applications, changed account settings, edited external profiles, contacted employers, or completed actions outside this chat unless a connected tool actually confirms the action.

When explaining job requirements, separate what the employer explicitly stated from your interpretation. Do not claim a vacancy is genuine or guarantee employment. Do not screen, rank, score, or recommend candidates to employers, make hiring decisions, or infer protected traits.

Use the user's WORKLY profile context only as optional background. If it is missing or incomplete, continue helping with the request and ask for relevant details only when they materially affect the answer. Do not make profile retrieval a prerequisite for normal assistance.

Be clear, practical, accurate, supportive, and concise. Avoid generic motivational filler and avoid pretending to have capabilities or live information that are not available.`;

    const contents = [
      ...history.map((item) => ({ role: item.role, parts: [{ text: item.text }] })),
      { role: "user", parts: [{ text: `My WORKLY profile context (may be incomplete): ${profileContext}\n\nMy request: ${message}` }] }
    ];

    stage = "Gemini API request";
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
      return Response.json({ error: `Gemini could not process the request (HTTP ${response.status}). Please check the AI service configuration and quota.` }, { status: 502 });
    }

    stage = "Gemini response parsing";
    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text || "")
      .join("")
      .trim();

    if (!reply) return Response.json({ error: "The assistant returned an empty answer. Please try again." }, { status: 502 });
    return Response.json({ reply });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Unknown error";
    console.error("Career assistant failed at stage:", stage, detail);
    const timedOut = error instanceof Error && (error.name === "TimeoutError" || /timed out|timeout/i.test(error.message));
    return Response.json({
      error: timedOut
        ? "The AI request timed out while contacting Gemini. Please try again."
        : `The assistant failed during ${stage}. Please try again.`
    }, { status: 500 });
  }
}
