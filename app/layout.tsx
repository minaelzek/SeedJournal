import type { Metadata, Viewport } from "next";
import Link from "next/link";
import localFont from "next/font/local";
import { RegisterServiceWorker } from "@/features/shell/RegisterServiceWorker";
import { publicSiteOrigin } from "@/lib/site";
import "./globals.css";

const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  variable: "--font-inter",
  display: "swap",
  weight: "100 900",
  fallback: ["sans-serif"],
});

const newsreader = localFont({
  src: "./fonts/newsreader-latin.woff2",
  variable: "--font-newsreader",
  display: "swap",
  weight: "200 800",
  fallback: ["serif"],
});

const metadataBase = publicSiteOrigin();

export const metadata: Metadata = {
  metadataBase,
  title: {
    default: "Seed Journal",
    template: "%s · Seed Journal",
  },
  description:
    "A private reflection journal. Write a page, meet a gentle follow-up, and watch a living sakura grow.",
  applicationName: "Seed Journal",
  alternates: { canonical: "/welcome" },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Seed Journal",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "Seed Journal",
    description:
      "A private reflection journal. Write a page, meet a gentle follow-up, and watch a living sakura grow.",
    type: "website",
    images: [{ url: "/og.png" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Seed Journal",
    description:
      "A private reflection journal. Write a page, meet a gentle follow-up, and watch a living sakura grow.",
    images: ["/og.png"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#c78179",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-CA">
      <body className={`${inter.variable} ${newsreader.variable}`}>
        {children}
        <footer className="sj-site-footer">
          <nav aria-label="Legal">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </nav>
        </footer>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
