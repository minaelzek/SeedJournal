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
  preload: true,
  fallback: ["sans-serif"],
});

const newsreader = localFont({
  src: "./fonts/newsreader-latin.woff2",
  variable: "--font-newsreader",
  display: "swap",
  weight: "200 800",
  preload: true,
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
    "A private reflection ritual that nurtures a living sakura tree.",
  applicationName: "Seed Journal",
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
      "A private reflection ritual that nurtures a living sakura tree.",
    type: "website",
    images: [{ url: "/og.png" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Seed Journal",
    description:
      "A private reflection ritual that nurtures a living sakura tree.",
    images: ["/og.png"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f4ee" },
    { media: "(prefers-color-scheme: dark)", color: "#1c221e" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${newsreader.variable}`}>
        {children}
        <footer className="sj-site-footer">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </footer>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
