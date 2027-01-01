"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";

export function WorklyAiLauncher() {
  const pathname = usePathname();
  if (pathname === "/career/assistant" || pathname.startsWith("/career/assistant/")) return null;
  return (
    <Link className="workly-ai-launcher" href="/career/assistant" aria-label="Open WORKLY AI support">
      <span className="workly-ai-launcher-icon"><MessageCircle size={21} /></span>
      <span className="workly-ai-launcher-copy"><strong>WORKLY AI</strong><small>Need help? Chat with us</small></span>
      <span className="workly-ai-launcher-status" aria-hidden="true" />
    </Link>
  );
}
