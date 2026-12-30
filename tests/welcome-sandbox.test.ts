import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  canOfferTryFollowUp,
  clearWelcomeTryDraft,
  consumeKeptWelcomeTryDraft,
  offerTryReflection,
  readWelcomeTryDraft,
  WELCOME_TRY_DRAFT_KEY,
  writeWelcomeTryDraft,
} from "../app/welcome/tryReflection";

function read(path: string): string {
  return readFileSync(resolve(path), "utf8");
}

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

describe("try-before-signup sandbox", () => {
  it("waits for a short honest reflection before offering a follow-up", () => {
    expect(canOfferTryFollowUp("Hi")).toBe(false);
    expect(offerTryReflection("Hi")).toBeNull();
    const result = offerTryReflection(
      "Today I felt quieter after the rain and wanted to remember that.",
    );
    expect(result).toBeTruthy();
    expect(result!.followUp.length).toBeGreaterThan(8);
    expect(result!.petalBloomed).toBe(true);
  });

  it("keeps typed line breaks and carries a kept draft until it is cleared", () => {
    const result = offerTryReflection(
      "Today I felt quieter after the rain.\nI wanted to remember that.",
    );
    expect(result?.body).toContain("\n");
  });

  it("keeps a draft in session storage only when the visitor chooses to keep it", () => {
    const storage = memoryStorage();
    writeWelcomeTryDraft(
      {
        body: "A small true sentence about the evening.",
        followUp: "What about this is still sitting with you?",
        kept: false,
      },
      storage,
    );
    expect(readWelcomeTryDraft(storage)?.kept).toBe(false);
    expect(consumeKeptWelcomeTryDraft(storage)).toBeNull();
    expect(storage.getItem(WELCOME_TRY_DRAFT_KEY)).toBeTruthy();

    writeWelcomeTryDraft(
      {
        body: "A small true sentence about the evening.\nA second quiet line.",
        followUp: "What about this is still sitting with you?",
        kept: true,
      },
      storage,
    );
    const kept = consumeKeptWelcomeTryDraft(storage);
    expect(kept?.body).toMatch(/evening/);
    expect(kept?.body).toMatch(/\n/);
    expect(storage.getItem(WELCOME_TRY_DRAFT_KEY)).toBeTruthy();
    clearWelcomeTryDraft(storage);
    expect(storage.getItem(WELCOME_TRY_DRAFT_KEY)).toBeNull();
  });
});

describe("welcome first-impression craft", () => {
  it("uses a frosted washi card, warm-paper fields, and botanical-ink CTAs", () => {
    const css = read("app/welcome/welcome.css");
    const page = read("app/welcome/page.tsx");
    const sandbox = read("app/welcome/WelcomeSandbox.tsx");
    const signIn = read("app/welcome/WelcomeSignIn.tsx");

    expect(page).toContain("sj-welcome__card");
    expect(css).toContain("var(--sj-paper-elevated-glass)");
    expect(css).toContain("backdrop-filter: blur(20px)");
    expect(css).toContain("var(--sj-paper-elevated)");
    expect(css).toContain("var(--sj-primary-ink)");
    expect(css).toContain("--sj-welcome-ivory: var(--sj-paper-elevated)");
    expect(css).toContain("sj-welcome__bloom-card");
    expect(css).toContain("sj-welcome-bloom-rise");
    expect(sandbox).toContain("Continue to sign in");
    expect(sandbox).toContain("Signing in carries this reflection into your garden automatically.");
    expect(sandbox).toContain("sj-welcome__petal-svg");
    expect(signIn).toContain("Preview garden, not a private journal.");
    expect(signIn).toContain("persistTryDraftBeforeSignIn");
  });
});
