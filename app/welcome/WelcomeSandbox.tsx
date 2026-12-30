"use client";

import { useMemo, useRef, useState } from "react";
import {
  canOfferTryFollowUp,
  offerTryReflection,
  WELCOME_TRY_MAX_CHARS,
  writeWelcomeTryDraft,
} from "./tryReflection";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function continueToSignIn() {
  const auth = document.querySelector(".sj-welcome__auth");
  if (!(auth instanceof HTMLElement)) return;
  auth.scrollIntoView({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    block: "nearest",
  });
  const focusable = auth.querySelector<HTMLElement>(
    "input:not(:disabled), button:not(:disabled), summary",
  );
  focusable?.focus();
}

export function WelcomeSandbox() {
  const [body, setBody] = useState("");
  const [result, setResult] = useState<ReturnType<typeof offerTryReflection>>(null);
  const [kept, setKept] = useState(false);
  const followUpRef = useRef<HTMLParagraphElement>(null);
  const ready = useMemo(() => canOfferTryFollowUp(body), [body]);

  const reveal = () => {
    const next = offerTryReflection(body);
    setResult(next);
    setKept(false);
    if (typeof window !== "undefined") {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    }
    if (next?.petalBloomed && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("seedjournal:welcome-bloom"));
    }
    window.requestAnimationFrame(() => {
      followUpRef.current?.focus({ preventScroll: true });
    });
  };

  const keep = () => {
    if (!result) return;
    writeWelcomeTryDraft({
      body: result.body,
      followUp: result.followUp,
      kept: true,
    });
    setKept(true);
  };

  return (
    <section
      className="sj-welcome__sandbox"
      data-bloomed={result ? true : undefined}
      aria-labelledby="sj-welcome-try-title"
    >
      <h2 id="sj-welcome-try-title">Try one reflection</h2>
      <p className="sj-welcome__sandbox-lede">
        No account needed. Write a sentence or two, meet a follow-up, and
        watch a petal open.
      </p>
      <label className="sj-welcome__sandbox-label" htmlFor="sj-welcome-try-body">
        Try a quiet line
      </label>
      <textarea
        id="sj-welcome-try-body"
        className="sj-welcome__sandbox-field"
        rows={3}
        maxLength={WELCOME_TRY_MAX_CHARS}
        value={body}
        placeholder="One or two sentences is enough."
        onChange={(event) => {
          setBody(event.target.value);
          setResult(null);
          setKept(false);
        }}
      />
      <button
        type="button"
        className="sj-welcome__cta sj-welcome__cta--sandbox"
        onClick={reveal}
        disabled={!ready}
      >
        See the follow-up
      </button>
      {result ? (
        <div className="sj-welcome__sandbox-result" role="status">
          <div className="sj-welcome__bloom-card">
            <div
              className="sj-welcome__petal"
              data-bloomed={result.petalBloomed || undefined}
              aria-hidden="true"
            >
              <svg
                className="sj-welcome__petal-svg"
                viewBox="0 0 48 56"
                focusable="false"
              >
                <path
                  d="M24 6.2c1.4 3.6 3.2 5.4 6.6 6.2 5.8 1.4 10.8 7.2 10.6 14.4-.2 8.2-6.4 16.6-17.2 22.4C13 43.4 6.8 35 6.6 26.8 6.4 19.6 11.4 13.8 17.2 12.4 20.6 11.6 22.6 9.8 24 6.2Z"
                  fill="url(#sj-welcome-petal-fill)"
                />
                <path
                  d="M24 12.4c.15 9.2.2 18.6 0 28.2"
                  fill="none"
                  stroke="rgb(255 253 249 / 58%)"
                  strokeWidth="1.15"
                  strokeLinecap="round"
                />
                <defs>
                  <linearGradient
                    id="sj-welcome-petal-fill"
                    x1="12"
                    y1="8"
                    x2="36"
                    y2="50"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#fff8f4" />
                    <stop offset="0.38" stopColor="#f3c0cb" />
                    <stop offset="1" stopColor="#c78179" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <p
              ref={followUpRef}
              className="sj-welcome__sandbox-follow"
              tabIndex={-1}
            >
              {result.followUp}
            </p>
            <p className="sj-welcome__sandbox-bloom">A memory petal opened.</p>
            <div className="sj-welcome__bloom-actions">
              <button
                type="button"
                className="sj-welcome__ghost"
                onClick={keep}
              >
                {kept ? "Saved on this device" : "Keep this reflection"}
              </button>
              <button
                type="button"
                className="sj-welcome__signin-path"
                onClick={continueToSignIn}
              >
                Continue to sign in
              </button>
            </div>
            {kept ? (
              <p className="sj-welcome__footnote">
                Sign in below to open this draft in your garden. It stays on
                this device until then.
              </p>
            ) : (
              <p className="sj-welcome__footnote">
                Sign in to bring this reflection with you.
              </p>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
