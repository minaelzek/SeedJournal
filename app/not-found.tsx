import type { Metadata } from "next";
import Link from "next/link";
import { SeedJournalMark } from "@/features/brand/SeedJournalMark";
import { SkipLink } from "@/features/shell/SkipLink";
import { absolutePublicUrl } from "@/lib/site";
import { NotFoundTitle } from "./not-found-title";
import "@/features/shell/shell.css";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This address is not part of Seed Journal.",
  robots: { index: false, follow: false },
  alternates: { canonical: absolutePublicUrl("/welcome") },
};

export default function NotFound() {
  return (
    <>
      <NotFoundTitle />
      <SkipLink />
      <main className="sj-lost" id="main-content" tabIndex={-1}>
        <SeedJournalMark size="lg" tile title="Seed Journal" />
        <h1>This path does not grow here.</h1>
        <p>The page you asked for is not in this garden.</p>
        <Link className="sj-lost__home" href="/">
          Return home
        </Link>
      </main>
    </>
  );
}
