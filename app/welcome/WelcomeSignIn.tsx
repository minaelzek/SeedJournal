"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { destinationAfterSignIn } from "@/lib/auth/safe-next";
import {
  offerTryReflection,
  writeWelcomeTryDraft,
} from "./tryReflection";

function persistTryDraftBeforeSignIn() {
  if (typeof document === "undefined") return;
  const field = document.getElementById(
    "sj-welcome-try-body",
  ) as HTMLTextAreaElement | null;
  const result = offerTryReflection(field?.value ?? "");
  if (!result) return;
  writeWelcomeTryDraft({
    body: result.body,
    followUp: result.followUp,
    kept: true,
  });
}

function afterSignInPath(): string {
  return destinationAfterSignIn(
    new URLSearchParams(window.location.search).get("next"),
  );
}

interface AuthProviders {
  google: { enabled: boolean; clientId?: string };
  apple: { enabled: boolean; clientId?: string };
  localGarden: boolean;
  previewGarden: boolean;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            nonce?: string;
            ux_mode?: "popup";
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme: "outline";
              size: "large";
              shape: "pill";
              text: "continue_with";
              width: number;
            },
          ) => void;
        };
      };
    };
    AppleID?: {
      auth: {
        init: (config: {
          clientId: string;
          scope: string;
          redirectURI: string;
          nonce?: string;
          usePopup: boolean;
        }) => void;
        signIn: () => Promise<{
          authorization?: { id_token?: string };
        }>;
      };
    };
  }
}

export function WelcomeSignIn({
  initialProviders,
}: {
  initialProviders: AuthProviders;
}) {
  const [providers] = useState<AuthProviders>(initialProviders);
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [previewKey, setPreviewKey] = useState("");
  const googleButton = useRef<HTMLDivElement>(null);

  const completeSocial = useCallback(
    async (provider: "google" | "apple", idToken: string) => {
      persistTryDraftBeforeSignIn();
      setPending(true);
      setError(undefined);
      try {
        const token = await ensureCsrf();
        const response = await fetch("/api/auth/social", {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "content-type": "application/json",
            "x-seedjournal-csrf": token,
          },
          body: JSON.stringify({ provider, idToken }),
        });
        if (!response.ok) {
          throw new Error("sign-in");
        }
        window.location.assign(afterSignInPath());
      } catch {
        setError(
          "That sign-in didn’t finish. Check your connection, then try Google or Apple again.",
        );
        setPending(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!providers?.google.enabled || !providers.google.clientId) return;
    const clientId = providers.google.clientId;
    const mount = googleButton.current;
    if (!mount) return;

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      if (!window.google || !mount) return;
      void fetchOauthNonce()
        .then((nonce) => {
          if (!window.google || !mount) return;
          window.google.accounts.id.initialize({
            client_id: clientId,
            nonce,
            ux_mode: "popup",
            callback: (response) => {
              void completeSocial("google", response.credential);
            },
          });
        })
        .then(() => {
          if (!window.google || !mount) return;
          const width = Math.max(
            240,
            Math.min(320, Math.floor(mount.getBoundingClientRect().width) || 320),
          );
          window.google.accounts.id.renderButton(mount, {
            theme: "outline",
            size: "large",
            shape: "pill",
            text: "continue_with",
            width,
          });
        })
        .catch(() => {
          setError(
            "The garden could not open that sign-in. Check your connection, then try Google or Apple again.",
          );
        });
    };
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [completeSocial, providers]);

  const continuePreview = async () => {
    persistTryDraftBeforeSignIn();
    setPending(true);
    setError(undefined);
    try {
      const token = await ensureCsrf();
      const response = await fetch("/api/auth/preview-session", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "content-type": "application/json",
          "x-seedjournal-csrf": token,
        },
        body: JSON.stringify({ previewKey }),
      });
      if (!response.ok) throw new Error("preview");
      window.location.assign(afterSignInPath());
    } catch {
      setError("That test journal key was not accepted.");
      setPending(false);
    }
  };

  const continueLocal = async () => {
    persistTryDraftBeforeSignIn();
    setPending(true);
    setError(undefined);
    try {
      const token = await ensureCsrf();
      const response = await fetch("/api/auth/dev-session", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "content-type": "application/json",
          "x-seedjournal-csrf": token,
        },
        body: JSON.stringify({}),
      });
      if (!response.ok) throw new Error("local");
      window.location.assign(afterSignInPath());
    } catch {
      setError("This journal could not open.");
      setPending(false);
    }
  };

  const signInWithApple = async () => {
    if (!providers?.apple.enabled || !providers.apple.clientId) return;
    persistTryDraftBeforeSignIn();
    setPending(true);
    setError(undefined);
    try {
      await loadAppleScript();
      const nonce = await fetchOauthNonce();
      window.AppleID?.auth.init({
        clientId: providers.apple.clientId,
        scope: "name email",
        // Apple and Google must allow this exact origin. On workers.dev that is
        // the URL Wrangler prints; a later custom domain is this origin too.
        redirectURI: window.location.origin,
        nonce,
        usePopup: true,
      });
      const result = await window.AppleID?.auth.signIn();
      const idToken = result?.authorization?.id_token;
      if (!idToken) throw new Error("apple");
      await completeSocial("apple", idToken);
    } catch {
      setError(
        "Apple sign-in did not finish. You can try again, or continue with Google.",
      );
      setPending(false);
    }
  };

  return (
    <div className="sj-welcome__auth" aria-busy={pending || undefined}>
      {providers?.google.enabled ? (
        <div
          ref={googleButton}
          className="sj-welcome__google"
          inert={pending ? true : undefined}
        />
      ) : null}
      {providers?.apple.enabled ? (
        <button
          type="button"
          className="sj-welcome__cta sj-welcome__cta--apple"
          onClick={() => void signInWithApple()}
          disabled={pending}
        >
          Continue with Apple
        </button>
      ) : null}
      {providers?.localGarden ? (
        <button
          type="button"
          className="sj-welcome__cta"
          onClick={() => void continueLocal()}
          disabled={pending}
        >
          {pending ? "Opening…" : "Continue in this garden"}
        </button>
      ) : null}
      {providers?.previewGarden ? (
        <form
          className="sj-welcome__preview"
          onSubmit={(event) => {
            event.preventDefault();
            void continuePreview();
          }}
        >
          <p className="sj-welcome__preview-banner" role="status">
            Preview journal, not a private one.
          </p>
          <label className="sj-welcome__preview-label" htmlFor="sj-preview-key">
            Test journal key
          </label>
          <input
            id="sj-preview-key"
            className="sj-welcome__preview-input"
            type="password"
            name="previewKey"
            autoComplete="off"
            value={previewKey}
            onChange={(event) => setPreviewKey(event.target.value)}
            disabled={pending}
          />
          <button
            type="submit"
            className="sj-welcome__cta"
            disabled={pending || previewKey.trim().length === 0}
          >
            {pending ? "Opening…" : "Open a test journal"}
          </button>
        </form>
      ) : null}
      {!providers.google.enabled &&
      !providers.apple.enabled &&
      !providers.localGarden &&
      !providers.previewGarden ? (
        <p className="sj-welcome__footnote">
          This garden opens with Google or Apple. Sign-in is not ready on
          this host yet.
        </p>
      ) : null}
      {pending ? (
        <p className="sj-welcome__status" role="status">
          Opening your journal…
        </p>
      ) : null}
      {error ? (
        <p className="sj-welcome__error" role="alert">
          {error}
        </p>
      ) : null}
      <details className="sj-welcome__privacy-note">
        <summary>How privacy works</summary>
        <p>
          Private to your Google or Apple account. Entries are encrypted before
          they are stored. A signed-in session can open them. This is
          account-private, not a lock that even we cannot open.
        </p>
        <Link className="sj-welcome__privacy" href="/privacy">
          Read the full privacy note
        </Link>
      </details>
    </div>
  );
}

async function ensureCsrf(): Promise<string> {
  const response = await fetch("/api/auth/csrf", { cache: "no-store" });
  if (!response.ok) throw new Error("csrf");
  const body = (await response.json()) as { csrfToken?: string };
  if (!body.csrfToken) throw new Error("csrf");
  return body.csrfToken;
}

async function fetchOauthNonce(): Promise<string> {
  const response = await fetch("/api/auth/nonce", {
    cache: "no-store",
    credentials: "same-origin",
  });
  if (!response.ok) throw new Error("nonce");
  const body = (await response.json()) as { nonce?: string };
  if (!body.nonce) throw new Error("nonce");
  return body.nonce;
}

function loadAppleScript(): Promise<void> {
  if (window.AppleID) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src =
      "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("apple-script"));
    document.head.appendChild(script);
  });
}
