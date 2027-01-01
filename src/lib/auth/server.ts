import { createNeonAuth } from "@neon/auth/next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export function getAuth() {
  const env = getCloudflareContext().env as Record<string, string | undefined>;
  const baseUrl = env.NEON_AUTH_BASE_URL;
  const cookieSecret = env.NEON_AUTH_COOKIE_SECRET;

  if (!baseUrl || !cookieSecret) {
    throw new Error("WORKLY authentication is not configured on this deployment.");
  }

  return createNeonAuth({
    baseUrl,
    cookies: { secret: cookieSecret },
  });
}
