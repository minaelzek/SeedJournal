import { describe, expect, it } from "vitest";
import {
  INSTALL_DISMISS_COOLDOWN_MS,
  INSTALL_DISMISSED_AT_KEY,
  canOfferIosHomeScreenHint,
  detectIosSafari,
  detectStandaloneDisplay,
  isInstallPromptEligible,
  persistInstallDismissed,
  readInstallDismissedAt,
} from "../features/brand/installEligibility";

function memoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    removeItem(key: string) {
      map.delete(key);
    },
  };
}

describe("install prompt eligibility", () => {
  it("stays hidden when no reflection has been saved", () => {
    expect(
      isInstallPromptEligible({
        savedReflectionCount: 0,
        standalone: false,
        completed: false,
        dismissedAt: null,
      }),
    ).toBe(false);
  });

  it("stays hidden when the app is already running standalone", () => {
    expect(
      isInstallPromptEligible({
        savedReflectionCount: 1,
        standalone: true,
        completed: false,
        dismissedAt: null,
      }),
    ).toBe(false);

    expect(
      detectStandaloneDisplay({
        navigator: { standalone: true },
        matchMedia: () => ({ matches: false }),
      }),
    ).toBe(true);

    expect(
      detectStandaloneDisplay({
        navigator: {},
        matchMedia: (query) => ({
          matches: query === "(display-mode: standalone)",
        }),
      }),
    ).toBe(true);
  });

  it("stays hidden when the prompt was dismissed within 90 days", () => {
    const now = Date.UTC(2026, 11, 30);
    expect(
      isInstallPromptEligible({
        savedReflectionCount: 2,
        standalone: false,
        completed: false,
        dismissedAt: now - INSTALL_DISMISS_COOLDOWN_MS + 60_000,
        now,
      }),
    ).toBe(false);

    const storage = memoryStorage();
    persistInstallDismissed(now, storage);
    expect(storage.getItem(INSTALL_DISMISSED_AT_KEY)).toBe(String(now));
    expect(readInstallDismissedAt(storage)).toBe(now);
  });

  it("is eligible after one saved reflection when not dismissed", () => {
    expect(
      isInstallPromptEligible({
        savedReflectionCount: 1,
        standalone: false,
        completed: false,
        dismissedAt: null,
      }),
    ).toBe(true);
  });

  it("stays hidden after install is marked complete", () => {
    expect(
      isInstallPromptEligible({
        savedReflectionCount: 3,
        standalone: false,
        completed: true,
        dismissedAt: null,
      }),
    ).toBe(false);
  });

  it("detects iOS Safari apart from Chrome on iOS, while still allowing a Home Screen hint", () => {
    const safari = {
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
      platform: "iPhone",
      maxTouchPoints: 5,
    };
    const chromeIos = {
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/129.0.6668.69 Mobile/15E148 Safari/604.1",
      platform: "iPhone",
      maxTouchPoints: 5,
    };

    expect(detectIosSafari(safari)).toBe(true);
    expect(detectIosSafari(chromeIos)).toBe(false);
    expect(canOfferIosHomeScreenHint(safari)).toBe(true);
    expect(canOfferIosHomeScreenHint(chromeIos)).toBe(true);
  });
});
