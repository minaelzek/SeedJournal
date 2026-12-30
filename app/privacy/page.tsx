import type { Metadata } from "next";
import Link from "next/link";
import { SeedJournalMark } from "@/features/brand/SeedJournalMark";
import { SkipLink } from "@/features/shell/SkipLink";
import "./privacy.css";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "What Seed Journal encrypts, what a signed-in session can open, and how export and restore work.",
  robots: { index: true, follow: true },
};

export default function PrivacyPage() {
  return (
    <div className="sj-privacy">
      <SkipLink />
      <nav className="sj-privacy__nav" aria-label="Privacy">
        <Link className="sj-privacy__brand" href="/welcome">
          <SeedJournalMark size="sm" />
          Seed Journal
        </Link>
        <Link href="/terms">Terms</Link>
      </nav>
      <main id="main-content" tabIndex={-1}>
        <article>
          <p className="sj-eyebrow sj-privacy__eyebrow">A private garden</p>
          <h1>How a journal is kept.</h1>
          <p className="sj-privacy__lede">
            The words are yours. The garden can open them only while you are
            signed in. This page says exactly what that means, including what
            the operator can still see.
          </p>

          <section>
            <h2>What is encrypted</h2>
            <p>
              Each entry is encrypted on this device with AES-256-GCM before it
              is stored. The writing, the question, the mood, and the line you
              chose to carry are in that encrypted form. The additional
              authenticated data binds each ciphertext to the account, the entry
              id, and the revision, so a stored blob cannot be moved onto
              another journal. Seed Journal does not keep a recording of your
              voice. If you dictate, the browser may send audio to its own speech
              service. Only the words that land in the entry are saved.
            </p>
          </section>

          <section>
            <h2>What a signed-in session can open</h2>
            <p>
              Sign-in is with Google or Apple when those providers are
              configured. There is no separate passphrase for daily use. After
              you sign in, this garden receives the account data key for that
              session and can unwrap the journal. That is account-private. It is
              not a lock that even we cannot open: the Worker holds a wrap key
              that can unwrap the account data key.
            </p>
          </section>

          <section>
            <h2>What the server still knows</h2>
            <p>
              The server stores the encrypted entries (ciphertext, IV, and
              revision) and the account they belong to. It also keeps what it
              needs to hold the garden together: that an entry exists, whether
              it is still a draft, when it was written and completed, the local
              calendar day, and the order in which the tree grew. Account
              records can include the email and display name from Google or
              Apple, a tree seed, and session timestamps. It does not keep a
              separate plain copy of the writing. It does keep the wrapped
              account key, so a signed-in session can read the writing.
            </p>
          </section>

          <section>
            <h2>Cookies, sessions, and abuse limits</h2>
            <p>
              A signed-in browser holds an HttpOnly session cookie and a CSRF
              cookie. Sessions expire after 30 days, or sooner if they sit idle
              for 12 hours. Signing out deletes the session on the server.
              Signing in issues a new session and retires the one that browser
              presented. Rate limits store a truncated client IP address for
              about a minute so a stolen preview key or a flood of writes cannot
              run unchecked. Those rows are not a journal of what you wrote.
            </p>
          </section>

          <section>
            <h2>Who else is involved</h2>
            <p>
              The live garden runs on Cloudflare Workers and stores records in
              Cloudflare D1. Google or Apple process the sign-in you choose.
              Cloudflare, Google, and Apple see the technical data their
              services need to deliver that request. Seed Journal does not sell
              journal content, does not run ads, and does not send entries to a
              paid AI service.
            </p>
          </section>

          <section>
            <h2>Preview gardens</h2>
            <p>
              When a preview key is configured, that key opens a shared test
              garden. A preview garden is not a private journal. Do not write
              anything there that you would not leave on a shared desk.
            </p>
          </section>

          <section>
            <h2>What delete removes</h2>
            <p>
              Deleting the journal removes the account, the entries, the wrapped
              key, and the tree from the live database, and clears the encrypted
              copy kept in this browser. Sessions for that account are closed.
              Cloudflare D1 keeps automatic Time Travel snapshots for 30 days
              after a change, including deletion. Those snapshots are a platform
              recovery window, not a copy the garden can open for you. If you
              want the words to survive, take a backup first and restore it
              after you sign in again.
            </p>
          </section>

          <section>
            <h2>Export and restore</h2>
            <p>
              Settings can download every entry. An encrypted backup is locked
              with a passphrase you choose at download time. Seed Journal does
              not keep that passphrase. With the file and the passphrase,
              Settings can restore the writing into a signed-in garden that has
              no entries yet. The restore happens on this device: the backup is
              opened, then each entry is encrypted again for the current
              account. A readable download is plain text. Anyone who receives
              that file can read every word. Treat either file as a paper
              journal that has left the desk.
            </p>
          </section>

          <section>
            <h2>How long records stay</h2>
            <p>
              Live account records stay until you delete the journal. Expired
              sessions and rate-limit rows are removed as they age out. Platform
              snapshots follow Cloudflare D1 Time Travel, currently 30 days.
            </p>
          </section>

          <section>
            <h2>Contact</h2>
            <p>
              Privacy questions and deletion requests can be opened on the
              project repository at{" "}
              <a href="https://github.com/minaelzek/SeedJournal">
                github.com/minaelzek/SeedJournal
              </a>
              . There is no separate support inbox. Do not paste journal text
              into a public issue.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
