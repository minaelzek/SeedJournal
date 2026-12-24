import type { Metadata } from "next";
import Link from "next/link";
import { SeedJournalMark } from "@/features/brand/SeedJournalMark";
import { SkipLink } from "@/features/shell/SkipLink";
import { NotFoundTitle } from "./not-found-title";
import "@/features/shell/shell.css";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <>
      <NotFoundTitle />
      <SkipLink />
      <main className="sj-lost" id="main-content" tabIndex={-1}>
        <SeedJournalMark size="lg" tile title="Seed Journal" />
        <h1>This path does not grow here.</h1>
        <Link className="sj-lost__home" href="/">
          Return home
        </Link>
      </main>
    </>
  );
}
