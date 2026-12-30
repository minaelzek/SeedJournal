import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { designSystemEnabled } from "../lib/design-system";

function read(path: string): string {
  return readFileSync(resolve(path), "utf8");
}

function lin(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const n = hex.replace("#", "");
  const r = Number.parseInt(n.slice(0, 2), 16);
  const g = Number.parseInt(n.slice(2, 4), 16);
  const b = Number.parseInt(n.slice(4, 6), 16);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a: string, b: string): number {
  const L1 = luminance(a);
  const L2 = luminance(b);
  const [hi, lo] = L1 > L2 ? [L1, L2] : [L2, L1];
  return (hi + 0.05) / (lo + 0.05);
}

const originalNodeEnv = process.env.NODE_ENV;
const mutableEnv = process.env as Record<string, string | undefined>;

afterEach(() => {
  if (originalNodeEnv === undefined) delete mutableEnv.NODE_ENV;
  else mutableEnv.NODE_ENV = originalNodeEnv;
});

describe("design system tokens and catalogue", () => {
  it("documents named type, space, size, and semantic colour tokens", () => {
    const globals = read("app/globals.css");
    for (const token of [
      "--type-display:",
      "--type-title-1:",
      "--type-title-2:",
      "--type-title-3:",
      "--type-headline:",
      "--type-body:",
      "--type-callout:",
      "--type-footnote:",
      "--type-caption:",
      "--space-1: 0.25rem",
      "--touch-min: 2.75rem",
      "--control-height-lg: 3.25rem",
      "--icon-md: 1.25rem",
      "--radius-pill: 999px",
      "--elevation-3:",
      "--color-accent: #8a3d48",
      "--color-success: #2f5a40",
      "prefers-color-scheme: dark",
    ]) {
      expect(globals).toContain(token);
    }
  });

  it("keeps semantic text pairs at WCAG 2.2 AA", () => {
    expect(contrast("#2f3b33", "#f8f4ee")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#4e5953", "#f8f4ee")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#8a3d48", "#f8f4ee")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#9e2a35", "#fffdf9")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#fffdf9", "#2f3b33")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#f3ede4", "#1c221e")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#c5cdc6", "#1c221e")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#f0b4b0", "#1c221e")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#1c221e", "#e8d5c4")).toBeGreaterThanOrEqual(4.5);
  });

  it("ships shared primitives and a documented catalogue", () => {
    expect(read("features/ui/primitives.css")).toContain(".sj-btn--primary");
    expect(read("features/ui/Button.tsx")).toContain("aria-busy");
    expect(read("docs/design-system.md")).toContain("## Screen audit");
    expect(read("app/design-system/page.tsx")).toContain("designSystemEnabled");
    expect(read("app/robots.ts")).toContain("/design-system");
  });

  it("hides the catalogue in production", () => {
    mutableEnv.NODE_ENV = "production";
    expect(designSystemEnabled()).toBe(false);
    mutableEnv.NODE_ENV = "development";
    expect(designSystemEnabled()).toBe(true);
  });
});
