import { getCloudflareContext } from "@opennextjs/cloudflare";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SearchIntent = {
  keywords: string;
  location: string;
  workplace: "remote" | "hybrid" | "onsite" | "";
  employment: "full-time" | "part-time" | "contract" | "internship" | "temporary" | "";
};

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const prompt = typeof body.prompt === "string" ? body.prompt.trim().slice(0, 500) : "";
    if (prompt.length < 3) {
      return Response.json({ error: "Describe the kind of job you want to find." }, { status: 400 });
    }

    const env = getCloudflareContext().env as Record<string, string | undefined>;
    const apiKey = env.GEMINI_API_KEY;
    if (!apiKey) {
      return Response.json({ error: "AI search is being configured. Please try again shortly." }, { status: 503 });
    }

    const instructions = `Convert the job seeker's natural language request into search filters for a job marketplace.
Return ONLY valid JSON with exactly these fields:
{"keywords":"short job title or skills keywords","location":"location or empty string","workplace":"remote, hybrid, onsite, or empty string","employment":"full-time, part-time, contract, internship, temporary, or empty string"}
Rules:
- Never invent requirements or locations.
- If no location or type is specified, use an empty string.
- Keep keywords concise and useful for matching job titles, company names, descriptions and skills.
- "work from anywhere" means workplace remote.
- Do not evaluate, rank, screen, score or recommend candidates. This is only job search query interpretation.
Job seeker request: ${prompt}`;

    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: instructions }] }],
        generationConfig: { temperature: 0.1, responseMimeType: "application/json" }
      }),
      signal: AbortSignal.timeout(20000)
    });

    if (!response.ok) {
      if (response.status === 429) return Response.json({ error: "AI search is busy right now. Please try again in a moment." }, { status: 429 });
      console.error("Gemini search request failed:", response.status);
      return Response.json({ error: "AI search couldn't process that request. Please try again." }, { status: 502 });
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || "").join("") || "";
    const parsed = JSON.parse(text) as Partial<SearchIntent>;
    const validWorkplaces = ["remote", "hybrid", "onsite", ""];
    const validEmployment = ["full-time", "part-time", "contract", "internship", "temporary", ""];
    const filters: SearchIntent = {
      keywords: typeof parsed.keywords === "string" ? parsed.keywords.trim().slice(0, 100) : "",
      location: typeof parsed.location === "string" ? parsed.location.trim().slice(0, 100) : "",
      workplace: validWorkplaces.includes(parsed.workplace || "") ? (parsed.workplace as SearchIntent["workplace"] || "") : "",
      employment: validEmployment.includes(parsed.employment || "") ? (parsed.employment as SearchIntent["employment"] || "") : ""
    };
    return Response.json({ filters });
  } catch (error) {
    console.error("AI search error:", error instanceof Error ? error.message : "Unknown error");
    return Response.json({ error: "AI search is temporarily unavailable. Please try again." }, { status: 500 });
  }
}
