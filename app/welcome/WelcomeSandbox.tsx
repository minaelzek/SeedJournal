"use client";

import { useMemo, useState } from "react";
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
  const ready = useMemo(() => canOfferTryFollowUp(body), [body]);

  const reveal = () => {
    const next = offerTryReflection(body);
    setResult(next);
    setKept(false);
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
    <section className="sj-welcome__sandbox" aria-labelledby="sj-welcome-try-title">
      <h2 id="sj-welcome-try-title">Try one reflection</h2>
      <p className="sj-welcome__sandbox-lede">
        No account needed. Write one or two honest sentences, meet a gentle
        follow-up, and watch a memory petal bloom.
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
                viewBox="0 0 36 44"
                focusable="false"
              >
                <path
                  d="M18 3.2c6.4 3.4 12.4 10.2 12.6 18.1.2 7.4-4.6 14.8-12.6 19.5C10 36.1 5.2 28.7 5.4 21.3 5.6 13.4 11.6 6.6 18 3.2Z"
                  fill="url(#sj-welcome-petal-fill)"
                />
                <path
                  d="M18 8.4c.2 8.6.4 17.4 0 26.4"
                  fill="none"
                  stroke="rgb(255 253 249 / 55%)"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                />
                <defs>
                  <linearGradient
                    id="sj-welcome-petal-fill"
                    x1="10"
                    y1="6"
                    x2="28"
                    y2="40"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#fff8f4" />
                    <stop offset="0.42" stopColor="#f0b7c4" />
                    <stop offset="1" stopColor="#c78179" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <p className="sj-welcome__sandbox-follow">{result.followUp}</p>
            <p className="sj-welcome__sandbox-bloom">A memory petal opened.</p>
            <div className="sj-welcome__bloom-actions">
              <button
                type="button"
                className="sj-welcome__ghost"
                onClick={keep}
              >
                {kept ? "This page will come with you" : "Keep this reflection"}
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
                Sign in below and the garden will open this draft. It stays on
                this device until then.
              </p>
            ) : (
              <p className="sj-welcome__footnote">
                Signing in carries this reflection into your garden automatically.
              </p>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
