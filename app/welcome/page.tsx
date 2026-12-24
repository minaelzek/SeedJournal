import Link from "next/link";
import { SkipLink } from "@/features/shell/SkipLink";
import { WelcomeLivingCompanion } from "./WelcomeLivingCompanion";
import { WelcomeSandbox } from "./WelcomeSandbox";
import { WelcomeSignIn } from "./WelcomeSignIn";
import "./welcome.css";

export const metadata = {
  title: "Welcome",
  description:
    "Private daily reflection with a gentle follow-up, and a living sakura that blooms from your memories.",
};

export default function WelcomePage() {
  return (
    <main className="sj-welcome" id="main-content">
      <SkipLink />
      <div className="sj-welcome__sky" aria-hidden="true" />
      <div className="sj-welcome__garden" aria-hidden="true">
        <WelcomeLivingCompanion />
      </div>
      <nav className="sj-welcome__nav" aria-label="Welcome">
        <span className="sj-welcome__wordmark">
          <span aria-hidden className="sj-welcome__seed" />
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
      <section className="sj-welcome__hero" aria-labelledby="sj-welcome-title">
        <p className="sj-welcome__eyebrow">Private daily reflection</p>
        <h1 id="sj-welcome-title">Write. Be met. Watch it bloom.</h1>
        <p className="sj-welcome__lede">
          SeedJournal is private daily reflection with a gentle follow-up — and
          a living sakura that blooms from the memories you keep.
        </p>
        <WelcomeSandbox />
        <WelcomeSignIn />
      </section>
    </main>
  );
}
