import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

function read(path: string): string {
  return readFileSync(resolve(path), "utf8");
}

describe("visual craft — welcome hero, brand, type scale", () => {
  it("frames the welcome canvas without the translateY seam hack", () => {
    const css = read("app/welcome/welcome.css");
    expect(css).not.toContain("translateY(-20%)");
    expect(css).not.toContain("translateY(-11%)");
    expect(css).toContain("sj-welcome__garden::after");
    expect(css).toContain("sj-welcome__seed-scene");
  });

  it("renders a crafted seed mark when WebGL is unavailable", () => {
    const companion = read("app/welcome/WelcomeLivingCompanion.tsx");
    const fallback = read("app/welcome/WelcomeSeedFallback.tsx");
    expect(companion).toContain("WelcomeSeedFallback");
    expect(companion).toContain("welcomeStage");
    expect(fallback).toContain("sj-welcome__seed-scene");
    expect(fallback).toContain("url(#sj-welcome-stone)");
    expect(read("features/garden/living-sakura/livingSakuraModel.ts")).toContain(
      "welcomeBloom",
    );
    expect(read("features/garden/living-sakura/gardenAtmosphere.tsx")).toContain(
      "createWelcomeGravelWashGeometry",
    );
  });

  it("uses one sakura-seed emblem across product surfaces", () => {
    const surfaces = [
      "app/welcome/page.tsx",
      "app/privacy/page.tsx",
      "app/terms/page.tsx",
      "app/not-found.tsx",
      "app/error.tsx",
      "features/shell/SeedJournalHeader.tsx",
    ];
    for (const surface of surfaces) {
      const source = read(surface);
      expect(
        source.includes("SeedJournalMark") ||
          source.includes("SeedJournalWordmark"),
      ).toBe(true);
    }
    expect(read("features/brand/SeedJournalWordmark.tsx")).toContain(
      "SeedJournalMark",
    );
    expect(read("app/icon.svg")).toContain("#5b3d2d");
    expect(read("public/icon.svg")).toContain("#e8a4b4");
    expect(read("public/og.svg")).toContain("Seed Journal");
  });

  it("documents an eight-step type scale floored at 12px", () => {
    const globals = read("app/globals.css");
    for (const token of [
      "--text-xs: 0.75rem",
      "--text-sm: 0.875rem",
      "--text-md: 1rem",
      "--text-lg: 1.125rem",
      "--text-xl: 1.25rem",
      "--text-2xl: 1.5rem",
      "--text-title:",
      "--text-display:",
    ]) {
      expect(globals).toContain(token);
    }
    expect(globals).toContain(".sj-eyebrow");
  });

  it("keeps product labels at or above the 12px floor", () => {
    const sheets = [
      "app/welcome/welcome.css",
      "app/privacy/privacy.css",
      "features/app/app.css",
      "features/shell/shell.css",
      "features/journal/journal.css",
      "features/archive/archive.css",
      "features/growth/growth.css",
      "features/garden/garden.css",
    ];
    for (const sheet of sheets) {
      const css = read(sheet);
      const sizes = [...css.matchAll(/font-size:\s*([0-9]*\.?[0-9]+)rem/g)];
      for (const match of sizes) {
        expect(Number(match[1])).toBeGreaterThanOrEqual(0.75);
      }
    }
  });

  it("pairs settings paper with primary ink instead of contrast !important", () => {
    const css = read("features/app/app.css");
    expect(css).not.toContain("color: #24302a !important");
    expect(css).toContain("color: var(--color-text-primary)");
  });

  it("establishes a warm washi paper surface system", () => {
    const globals = read("app/globals.css");
    expect(globals).toContain("--sj-paper-canvas: #f8f4ee");
    expect(globals).toContain("--sj-paper-elevated: #fffdf9");
    expect(globals).toContain("--sj-pill-active-text: #5a2d3c");
    expect(globals).toContain("--sj-primary-ink: #2f3b33");
    expect(read("features/archive/archive.css")).toContain("sj-archive__segment");
    expect(read("features/app/app.css")).toContain("sj-settings__links");
  });

  it("loads the shared primitive stylesheet from the global cascade", () => {
    expect(read("app/globals.css")).toContain("features/ui/primitives.css");
    expect(read("app/globals.css")).toContain("--type-body:");
  });
});
