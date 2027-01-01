import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import { WorklyAiLauncher } from "@/components/workly-ai-launcher";
import "./globals.css";

export const metadata: Metadata = {
  title: "WORKLY | Where talent meets opportunity",
  description:
    "Discover global job opportunities, build professional connections, and grow your career with WORKLY.",
  icons: { icon: "/workly-logo.jpg", shortcut: "/workly-logo.jpg" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}<WorklyAiLauncher /></Providers>
      </body>
    </html>
  );
}
