import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { VoiceCommandModal } from "@/components/voice/VoiceSupport";
import { AppProvider } from "@/lib/i18n/LocaleContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "MandiSetu — Netback Intelligence & Collective Selling",
  description:
    "AI-powered agricultural market intelligence, deterministic net realisation comparison, and FPO collective lot selling platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="mr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body className="min-h-screen antialiased bg-[#F7F4EC] text-[#182218]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#1B5E20] focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to main content
        </a>
        <AppProvider>
          <AppShell>{children}</AppShell>
          <VoiceCommandModal />
        </AppProvider>
      </body>
    </html>
  );
}
