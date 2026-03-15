import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "YT-ANLS | On-Device YouTube Video Analyzer",
  description: "Analyze YouTube video frames with on-device AI — no server, fully private.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-[#0f0f0f] text-white">
        {children}
      </body>
    </html>
  );
}
