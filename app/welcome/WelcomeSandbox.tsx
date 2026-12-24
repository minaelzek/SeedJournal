"use client";

import { useMemo, useState } from "react";
import {
  canOfferTryFollowUp,
  offerTryReflection,
  WELCOME_TRY_MAX_CHARS,
  writeWelcomeTryDraft,
} from "./tryReflection";

export function WelcomeSandbox() {
  const [body, setBody] = useState("");
  const [result, setResult] = useState<ReturnType<typeof offerTryReflection>>(null);
  const [kept, setKept] = useState(false);
  const ready = useMemo(() => canOfferTryFollowUp(body), [body]);

  const reveal = () => {
    const next = offerTryReflection(body);
    setResult(next);
    setKept(false);
    if (next?.petalBloomed && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("seedjournal:welcome-bloom"));
    }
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
          <p className="sj-welcome__sandbox-follow">{result.followUp}</p>
          <div
            className="sj-welcome__petal"
            data-bloomed={result.petalBloomed || undefined}
            aria-hidden="true"
          />
          <p className="sj-welcome__sandbox-bloom">A memory petal opened.</p>
          <button
            type="button"
            className="sj-welcome__ghost"
            onClick={keep}
          >
            {kept ? "This page will come with you" : "Keep this reflection"}
          </button>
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
      ) : null}
    </section>
  );
}
