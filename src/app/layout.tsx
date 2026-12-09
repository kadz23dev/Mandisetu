import type { Metadata } from "next";
import { Noto_Sans_Devanagari, Plus_Jakarta_Sans } from "next/font/google";
import { AppShell } from "@/components/layout/AppShell";
import { VoiceCommandModal } from "@/components/voice/VoiceSupport";
import { AppProvider } from "@/lib/i18n/LocaleContext";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
  display: "swap",
});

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
    <html
      lang="mr"
      className={`${plusJakarta.variable} ${notoDevanagari.variable}`}
    >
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
