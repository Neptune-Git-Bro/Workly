"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function WorklyAiLauncher() {
  const pathname = usePathname();
  if (pathname === "/career/assistant" || pathname.startsWith("/career/assistant/")) return null;
  return (
    <Link className="workly-ai-launcher" href="/career/assistant" aria-label="Open WORKLY AI assistant" title="WORKLY AI">
      <img src="/workly-logo.jpg" alt="" />
    </Link>
  );
}
