import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { formatJournalDate, JOURNAL_LOCALE } from "../lib/locale";
import { privatePageMetadata, publicPageMetadata } from "../lib/seo";

function read(path: string): string {
  return readFileSync(resolve(path), "utf8");
}

describe("accessibility, locale, and route metadata", () => {
  it("uses Canadian English for journal dates", () => {
    expect(JOURNAL_LOCALE).toBe("en-CA");
    expect(formatJournalDate(Date.UTC(2026, 11, 30), { dateStyle: "long", timeZone: "UTC" })).toMatch(
      /December 30, 2026/,
    );
  });

  it("marks public routes indexable and signed-in routes noindex", () => {
    expect(publicPageMetadata({
      title: "Welcome",
      description: "Welcome",
      path: "/welcome",
    }).robots).toEqual({ index: true, follow: true });
    expect(privatePageMetadata({
      title: "Home",
      description: "Home",
      path: "/",
    }).robots).toMatchObject({ index: false, follow: false });
  });

  it("keeps product copy free of the awkward keyboard instruction", () => {
    const home = read("features/shell/TreeFirstHome.tsx");
    expect(home).not.toContain("Use Explore memory petals");
    expect(home).toContain("Open a memory from the list to read that journal.");
    expect(read("app/layout.tsx")).toContain('lang="en-CA"');
    expect(read("public/offline.html")).toContain("You’re offline.");
    expect(read("public/offline.html")).not.toContain("local outbox");
  });

  it("does not let a late autosave rewrite a completed entry as a draft", () => {
    const app = read("features/app/SeedJournalApp.tsx");
    expect(app).toContain('existing?.state === "complete" || existing?.completedAt');
  });
});
