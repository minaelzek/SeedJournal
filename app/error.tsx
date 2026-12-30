"use client";

import Link from "next/link";
import { SeedJournalMark } from "@/features/brand/SeedJournalMark";
import { SkipLink } from "@/features/shell/SkipLink";
import "@/features/shell/shell.css";

export default function GardenError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <>
      <SkipLink />
      <main className="sj-lost" id="main-content" tabIndex={-1}>
        <SeedJournalMark size="lg" tile title="Seed Journal" />
        <h1>Something went wrong.</h1>
        <p>Your journal is still here. You can try again.</p>
        <div className="sj-lost__actions">
          <button type="button" className="sj-lost__retry" onClick={() => reset()}>
            Try again
          </button>
          <Link className="sj-lost__home" href="/">
            Return home
          </Link>
        </div>
      </main>
    </>
  );
}
