import Link from "next/link";
import { SeedJournalWordmark } from "@/features/brand/SeedJournalWordmark";
import { SkipLink } from "@/features/shell/SkipLink";
import { resolveWelcomeAuthProviders } from "@/lib/auth/welcome-providers";
import { WelcomeLivingCompanion } from "./WelcomeLivingCompanion";
import { WelcomeLockNotice } from "./WelcomeLockNotice";
import { WelcomeSandbox } from "./WelcomeSandbox";
import { WelcomeSignIn } from "./WelcomeSignIn";
import "./welcome.css";

export const metadata = {
  title: "Welcome",
  description:
    "Private daily reflection with a gentle follow-up, and a living sakura that blooms from your memories.",
};

export default function WelcomePage() {
  const providers = resolveWelcomeAuthProviders();

  return (
    <div className="sj-welcome">
      <SkipLink />
      <div className="sj-welcome__sky" aria-hidden="true" />
      <div className="sj-welcome__garden" aria-hidden="true">
        <WelcomeLivingCompanion />
      </div>
      <nav className="sj-welcome__nav" aria-label="Welcome">
        <div className="sj-welcome__brand">
          <SeedJournalWordmark className="sj-welcome__wordmark" />
          <p className="sj-welcome__trust">
            Private · Encrypted on this device · Yours alone
          </p>
        </div>
        <span className="sj-welcome__legal">
          <Link className="sj-welcome__privacy" href="/privacy">
            Privacy
          </Link>
          <Link className="sj-welcome__privacy" href="/terms">
            Terms
          </Link>
        </span>
      </nav>
      <main id="main-content" tabIndex={-1}>
        <WelcomeLockNotice />
        <section
          className="sj-welcome__hero sj-welcome__card"
          aria-labelledby="sj-welcome-title"
        >
          <p className="sj-eyebrow sj-welcome__eyebrow">Private daily reflection</p>
          <h1 id="sj-welcome-title">Write. Be met. Watch it bloom.</h1>
          <p className="sj-welcome__lede">
            SeedJournal is private daily reflection with a gentle follow-up — and
            a living sakura that blooms from the memories you keep.
          </p>
          <WelcomeSandbox />
          <WelcomeSignIn initialProviders={providers} />
        </section>
      </main>
    </div>
  );
}
