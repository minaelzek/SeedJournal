import { describe, expect, it } from "vitest";
import { absenceSleep, nextNamedGrowth } from "../features/growth/overnightLife";
import {
  describeTreeStage,
  seasonalCanopyCopy,
  stageGrowthMessage,
} from "../features/growth/stages";

const FORBIDDEN = /\b(streak|missed|fail|guilt|xp|score)\b/i;
const DEAD_ZONE = /crown is still answering/i;

describe("nextNamedGrowth", () => {
  it("names the next upcoming week-one preview without streak language", () => {
    expect(nextNamedGrowth(0)?.label).toBe("A cherry stone is waiting to open.");
    expect(nextNamedGrowth(1)?.label).toBe("Another lateral is reaching out.");
    expect(nextNamedGrowth(2)?.label).toBe("A third shoot is lengthening.");
    expect(nextNamedGrowth(3)?.label).toBe("The stem is taking on more pink life.");
    expect(nextNamedGrowth(4)?.label).toBe("The sprout is still lengthening.");
    expect(nextNamedGrowth(6)?.label).toBe("The sprout is still lengthening.");
    expect(nextNamedGrowth(7)?.label).toBe("A sapling whip is rising.");
    expect(nextNamedGrowth(10)?.label).toBe("A sapling whip is rising.");
    expect(nextNamedGrowth(11)?.label).toBe("A first lantern bud is forming.");
  });

  it("teases the next chapter at sapling, open-V, and vase gates", () => {
    expect(nextNamedGrowth(47)?.label).toBe("Low lanterns are lighting the V.");
    expect(nextNamedGrowth(95)?.label).toBe("Lanterns are lighting the low bough.");
    expect(nextNamedGrowth(191)?.label).toBe("The mature vase is opening its crown.");
  });

  it("names the next botanical micro-milestone through the former dead zones", () => {
    expect(nextNamedGrowth(12)?.label).toBe("Rain-washed bark is settling in.");
    expect(nextNamedGrowth(18)?.label).toBe("A spring breeze is moving through.");
    expect(nextNamedGrowth(24)?.label).toBe("Twilight petals are opening.");
    expect(nextNamedGrowth(30)?.label).toBe("Quiet moss is settling at the root.");
    expect(nextNamedGrowth(48)?.label).toBe("Rain-dark leaders are steadying.");
    expect(nextNamedGrowth(96)?.label).toBe(
      "Washed bark is keeping the rain color.",
    );
  });

  it("keeps a living seasonal cycle after the mature vase", () => {
    const spring = nextNamedGrowth(192, "2026-04-12");
    const later = nextNamedGrowth(250, "2026-04-12");
    expect(spring).toBeTruthy();
    expect(later).toBeTruthy();
    expect(spring!.label).not.toBe(later!.label);
    expect(nextNamedGrowth(400, "2026-12-02")?.description).toMatch(/season/i);
  });

  it("has no dead-zone fallback through 250+ entries", () => {
    const labels = new Set<string>();
    for (let count = 0; count <= 260; count += 1) {
      const named = nextNamedGrowth(count, "2026-07-01");
      expect(named).toBeTruthy();
      expect(named!.label).toBeTruthy();
      expect(named!.description).toBeTruthy();
      expect(`${named!.label} ${named!.description}`).not.toMatch(FORBIDDEN);
      expect(`${named!.label} ${named!.description}`).not.toMatch(DEAD_ZONE);
      labels.add(named!.label);
    }
    expect(labels.size).toBeGreaterThan(24);

    for (const [start, end] of [
      [12, 46],
      [48, 94],
      [96, 190],
    ] as const) {
      const span = new Set<string>();
      for (let count = start; count <= end; count += 1) {
        span.add(nextNamedGrowth(count)!.label);
      }
      expect(span.size).toBeGreaterThanOrEqual(5);
    }
  });

  it("keeps every preview free of score and absence-shame language", () => {
    for (let count = 0; count <= 191; count += 1) {
      const named = nextNamedGrowth(count);
      expect(named).toBeTruthy();
      expect(named!.label).toBeTruthy();
      expect(named!.description).toBeTruthy();
      expect(`${named!.label} ${named!.description}`).not.toMatch(FORBIDDEN);
    }
  });
});

describe("seasonal mature canopy", () => {
  it("describes post-mature seasonal life without changing earlier stages", () => {
    expect(seasonalCanopyCopy(191, "2026-04-01")).toBeNull();
    expect(seasonalCanopyCopy(192, "2026-04-01")?.title).toMatch(/spring/i);
    expect(describeTreeStage("mature", { memoryCount: 30, branchCount: 8 })).toBe(
      "Mature sakura with an open crown, 8 branches, and 30 memories.",
    );
    expect(
      describeTreeStage("mature", {
        memoryCount: 200,
        branchCount: 8,
        growthUnits: 200,
        localDay: "2026-10-02",
      }),
    ).toMatch(/autumn/i);
    expect(stageGrowthMessage("mature").title).toBe(
      "A full sakura stands in bloom.",
    );
    expect(
      stageGrowthMessage("mature", { growthUnits: 210, localDay: "2026-01-08" })
        .title,
    ).toMatch(/winter/i);
  });
});

describe("absenceSleep", () => {
  it("sleeps with dew only after the companion has begun and today is still open", () => {
    expect(absenceSleep({ hasBegun: true, tendedToday: false })).toEqual({
      sleeping: true,
      dew: true,
    });
    expect(absenceSleep({ hasBegun: true, tendedToday: true })).toEqual({
      sleeping: false,
      dew: false,
    });
    expect(absenceSleep({ hasBegun: false, tendedToday: false })).toEqual({
      sleeping: false,
      dew: false,
    });
    expect(absenceSleep({ hasBegun: false, tendedToday: true })).toEqual({
      sleeping: false,
      dew: false,
    });
  });
});
