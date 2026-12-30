import type { Metadata } from "next";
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
    "A private reflection ritual that nurtures a living sakura tree.",
  applicationName: "Seed Journal",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Seed Journal",
    statusBarStyle: "black-translucent",
    startupImage: [
      {
        url: "/splash/apple-splash-1179x2556.png",
        media:
          "(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3)",
      },
      {
        url: "/splash/apple-splash-1290x2796.png",
        media:
          "(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3)",
      },
      {
        url: "/splash/apple-splash-2048x2732.png",
        media:
          "(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2)",
      },
    ],
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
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
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Seed Journal" }],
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
        />
        <meta name="theme-color" content="#f8f4ee" />
        <meta name="color-scheme" content="light" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
      </head>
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
