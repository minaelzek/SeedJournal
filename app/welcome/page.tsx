import Link from "next/link";
import { SeedJournalMark } from "@/features/brand/SeedJournalMark";
import { SkipLink } from "@/features/shell/SkipLink";
import { resolveWelcomeAuthProviders } from "@/lib/auth/welcome-providers";
import { WelcomeLivingCompanion } from "./WelcomeLivingCompanion";
import { WelcomeSignIn } from "./WelcomeSignIn";
import "./welcome.css";

export const metadata = {
  title: "Welcome",
  description:
    "A private reflection ritual that nurtures a living sakura tree.",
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
        <span className="sj-welcome__wordmark">
          <SeedJournalMark size="sm" />
          Seed Journal
        </span>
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
        <section className="sj-welcome__hero" aria-labelledby="sj-welcome-title">
          <p className="sj-eyebrow sj-welcome__eyebrow">A private garden</p>
          <h1 id="sj-welcome-title">A seed is waiting.</h1>
          <p className="sj-welcome__lede">
            Write when you are ready. Each finished page becomes a memory petal
            on a living sakura that stays yours.
          </p>
          <WelcomeSignIn initialProviders={providers} />
        </section>
      </main>
    </div>
  );
}
