import { describe, expect, it } from "vitest";
import {
  listOpeningPrompts,
  OPENING_PROMPTS,
  selectSeasonAwarePrompts,
} from "../data/prompts/library";
import { selectDailyOpeningPrompt } from "../features/reflection";

describe("expanded season-aware prompt library", () => {
  const prompts = listOpeningPrompts();

  it("ships at least 160 unique opening prompts", () => {
    expect(prompts.length).toBeGreaterThanOrEqual(160);
    expect(new Set(prompts.map((prompt) => prompt.id)).size).toBe(prompts.length);
    expect(new Set(prompts.map((prompt) => prompt.text)).size).toBe(
      prompts.length,
    );
  });

  it("covers every original path and the requested seasons and hours", () => {
    expect(Object.keys(OPENING_PROMPTS)).toEqual([
      "moment",
      "feeling",
      "relationship",
      "decision",
      "change",
      "gratitude",
      "open",
    ]);
    for (const season of ["spring", "summer", "autumn", "winter"] as const) {
      expect(prompts.some((prompt) => prompt.season === season)).toBe(true);
    }
    expect(prompts.some((prompt) => prompt.moment === "morning")).toBe(true);
    expect(prompts.some((prompt) => prompt.moment === "evening")).toBe(true);
    for (const theme of [
      "gratitude",
      "release",
      "clarity",
      "turning-point",
    ] as const) {
      expect(prompts.some((prompt) => prompt.theme === theme)).toBe(true);
    }
  });

  it("prefers season-matching prompts without emptying a path", () => {
    const spring = selectSeasonAwarePrompts(OPENING_PROMPTS.moment, {
      localDay: "2026-04-12",
      hour: 8,
    });
    expect(spring.length).toBeGreaterThan(0);
    expect(spring.every((prompt) => prompt.season === "any" || prompt.season === "spring")).toBe(
      true,
    );
    expect(spring.some((prompt) => prompt.season === "winter")).toBe(false);

    const selected = selectDailyOpeningPrompt({
      category: "open",
      localDay: "2026-12-24",
      identitySeed: "account-1",
      hour: 21,
    });
    expect(selected.text).toBeTruthy();
    expect(selected.season === "any" || selected.season === "winter").toBe(true);
  });
});
