"use client";

import { useEffect, useId, useRef, useState } from "react";
import { SeedJournalMark } from "@/features/brand/SeedJournalMark";
import {
  INSTALL_PROMPT_DELAY_MS,
  canOfferIosHomeScreenHint,
  detectStandaloneDisplay,
  persistInstallCompleted,
  persistInstallDismissed,
  readInstallEligibilityFromEnvironment,
} from "./installEligibility";
import "./install-prompt.css";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

let capturedInstallEvent: BeforeInstallPromptEvent | null = null;

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    capturedInstallEvent = event as BeforeInstallPromptEvent;
  });
}

export interface InstallPromptProps {
  savedReflectionCount: number;
  /** Hold the card while a save ceremony or writing ritual is on screen. */
  paused?: boolean;
}

export function InstallPrompt({
  savedReflectionCount,
  paused = false,
}: InstallPromptProps) {
  const titleId = useId();
  const copyId = useId();
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(
    capturedInstallEvent,
  );
  const [deferredReady, setDeferredReady] = useState(
    Boolean(capturedInstallEvent),
  );
  const [visible, setVisible] = useState(false);
  const [iosHint, setIosHint] = useState(false);

  useEffect(() => {
    if (capturedInstallEvent) {
      deferredPromptRef.current = capturedInstallEvent;
      setDeferredReady(true);
    }

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      const promptEvent = event as BeforeInstallPromptEvent;
      capturedInstallEvent = promptEvent;
      deferredPromptRef.current = promptEvent;
      setDeferredReady(true);
    };
    const onInstalled = () => {
      persistInstallCompleted();
      capturedInstallEvent = null;
      deferredPromptRef.current = null;
      setDeferredReady(false);
      setVisible(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    if (paused) {
      setVisible(false);
      return;
    }

    const eligible = readInstallEligibilityFromEnvironment(savedReflectionCount);
    if (!eligible) {
      setVisible(false);
      return;
    }

    const ios = canOfferIosHomeScreenHint();
    const canNativeInstall = Boolean(deferredPromptRef.current) || deferredReady;
    if (!ios && !canNativeInstall) {
      setVisible(false);
      return;
    }
    if (detectStandaloneDisplay()) {
      setVisible(false);
      return;
    }

    const timer = window.setTimeout(() => {
      if (!readInstallEligibilityFromEnvironment(savedReflectionCount)) return;
      setIosHint(ios && !deferredPromptRef.current);
      setVisible(true);
    }, INSTALL_PROMPT_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [deferredReady, paused, savedReflectionCount]);

  if (!visible) return null;

  const dismiss = () => {
    persistInstallDismissed();
    setVisible(false);
  };

  const install = async () => {
    const deferred = deferredPromptRef.current;
    if (!deferred) return;
    try {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      capturedInstallEvent = null;
      deferredPromptRef.current = null;
      setDeferredReady(false);
      if (choice.outcome === "accepted") {
        persistInstallCompleted();
      } else {
        persistInstallDismissed();
      }
    } catch {
      persistInstallDismissed();
    }
    setVisible(false);
  };

  return (
    <aside
      className="sj-install-prompt"
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      aria-describedby={copyId}
    >
      <SeedJournalMark size="md" tile title="Seed Journal" />
      <div className="sj-install-prompt__copy">
        <h2 id={titleId}>Keep Seed Journal on your Home Screen</h2>
        <p id={copyId}>
          {iosHint
            ? "Tap Share, then Add to Home Screen. Your reflections stay private to this garden."
            : "Your reflections stay private to this garden."}
        </p>
      </div>
      <div className="sj-install-prompt__actions">
        {iosHint ? null : (
          <button
            type="button"
            className="sj-install-prompt__install sj-control"
            onClick={() => void install()}
          >
            Install
          </button>
        )}
        <button
          type="button"
          className="sj-install-prompt__dismiss sj-control"
          onClick={dismiss}
        >
          Not now
        </button>
      </div>
    </aside>
  );
}
