import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { Inter, Newsreader } from "next/font/google";
import { isWorkersDevHostname } from "@/lib/http/request-origin";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const hostHeader =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const host = hostHeader?.split(":")[0]?.trim() ?? "";
  const loopback =
    host === "localhost" || host === "127.0.0.1" || host === "::1";
  const protocol =
    requestHeaders.get("x-forwarded-proto") ?? (loopback ? "http" : "https");
  const metadataBase = hostHeader
    ? new URL(`${protocol}://${hostHeader}`)
    : undefined;
  const previewHost = host.length > 0 && isWorkersDevHostname(host);

  return {
    metadataBase,
    title: {
      default: "Seed Journal",
      template: "%s · Seed Journal",
    },
    description:
      "A private reflection ritual that nurtures a living sakura tree.",
    applicationName: "Seed Journal",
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
      images: metadataBase ? [{ url: new URL("/og.png", metadataBase) }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title: "Seed Journal",
      description:
        "A private reflection ritual that nurtures a living sakura tree.",
      images: metadataBase ? [new URL("/og.png", metadataBase)] : [],
    },
    robots: previewHost
      ? { index: false, follow: false }
      : { index: true, follow: true },
  };
}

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
      </body>
    </html>
  );
}
