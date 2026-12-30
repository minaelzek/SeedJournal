"use client";

import Link from "next/link";
import { SeedJournalMark } from "@/features/brand/SeedJournalMark";
import "@/features/shell/shell.css";

export default function GlobalGardenError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <main className="sj-lost" id="main-content" tabIndex={-1}>
          <SeedJournalMark size="lg" tile title="Seed Journal" />
          <h1>The garden stumbled.</h1>
          <p>Your journal is still encrypted on this device. Try again, or return home.</p>
          <div className="sj-lost__actions">
            <button type="button" className="sj-lost__retry" onClick={() => reset()}>
              Try again
            </button>
            <Link className="sj-lost__home" href="/">
              Return home
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
