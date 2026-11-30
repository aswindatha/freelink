import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";

import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { getSiteUrl } from "@/lib/site";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "FreeLink — Shorten links. Own your data. Free forever.",
    template: "%s · FreeLink",
  },
  description:
    "A free, open-source Bitly alternative. Shorten URLs, track clicks by country, device, and referrer, and keep full ownership of your analytics. No IP addresses stored.",
  applicationName: "FreeLink",
  alternates: {
    canonical: "/",
  },
  keywords: [
    "url shortener",
    "link shortener",
    "bitly alternative",
    "open source",
    "analytics",
    "supabase",
    "next.js",
    "privacy",
  ],
  authors: [{ name: "FreeLink contributors" }],
  openGraph: {
    title: "FreeLink — Shorten links. Own your data. Free forever.",
    description:
      "A free, open-source Bitly alternative with privacy-first click analytics.",
    type: "website",
    siteName: "FreeLink",
  },
  twitter: {
    card: "summary_large_image",
    title: "FreeLink — Shorten links. Own your data. Free forever.",
    description:
      "A free, open-source Bitly alternative with privacy-first click analytics.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-lg"
        >
          Skip to content
        </a>
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
        </div>
        <Toaster richColors position="top-center" theme="system" />
      </body>
    </html>
  );
}
