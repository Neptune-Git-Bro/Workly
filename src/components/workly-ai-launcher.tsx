"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot } from "lucide-react";

export function WorklyAiLauncher() {
  const pathname = usePathname();
  if (pathname === "/career/assistant" || pathname.startsWith("/career/assistant/")) return null;
  return (
    <Link className="workly-ai-launcher" href="/career/assistant" aria-label="Open WORKLY AI assistant" title="WORKLY AI assistant">
      <span className="workly-ai-launcher-symbol" aria-hidden="true">
        <Bot size={27} strokeWidth={2.1} />
        <span>AI</span>
      </span>
    </Link>
  );
}
