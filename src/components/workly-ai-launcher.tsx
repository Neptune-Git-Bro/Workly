"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, MessageCircle } from "lucide-react";

export function WorklyAiLauncher() {
  const pathname = usePathname();
  if (pathname === "/career/assistant" || pathname.startsWith("/career/assistant/")) return null;
  return (
    <Link className="workly-ai-launcher" href="/career/assistant" aria-label="Open WORKLY AI career assistant">
      <span className="workly-ai-launcher-icon"><Bot size={21} /></span>
      <span className="workly-ai-launcher-copy"><strong>Ask WORKLY AI</strong><small>Career help, CVs and more</small></span>
      <MessageCircle className="workly-ai-launcher-message" size={17} />
    </Link>
  );
}
