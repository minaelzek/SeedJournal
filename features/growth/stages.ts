import type { TreeStage } from "@/lib/contracts";

const STAGE_THRESHOLDS: ReadonlyArray<{
  minimumUnits: number;
  stage: TreeStage;
}> = [
  { minimumUnits: 192, stage: "mature" },
  { minimumUnits: 96, stage: "established" },
  { minimumUnits: 48, stage: "young-tree" },
  { minimumUnits: 12, stage: "sapling" },
  { minimumUnits: 1, stage: "sprout" },
  { minimumUnits: 0, stage: "seed" },
];

export function stageForGrowthUnits(totalUnits: number): TreeStage {
  const safeUnits = Number.isFinite(totalUnits)
    ? Math.max(0, Math.floor(totalUnits))
    : 0;
  return (
    STAGE_THRESHOLDS.find(({ minimumUnits }) => safeUnits >= minimumUnits)
      ?.stage ?? "seed"
  );
}

export interface TreeDescriptionOptions {
  memoryCount?: number;
  branchCount?: number;
  growthUnits?: number;
  localDay?: string;
}

export type GardenSeason = "spring" | "summer" | "autumn" | "winter";

export function gardenSeasonForLocalDay(localDay?: string): GardenSeason {
  const month =
    localDay && /^\d{4}-\d{2}-\d{2}$/u.test(localDay)
      ? Number(localDay.slice(5, 7))
      : new Date().getMonth() + 1;
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

const SEASONAL_CANOPY: Record<
  GardenSeason,
  { phrase: string; title: string; detail: string }
> = {
  spring: {
    phrase: "spring blossom returning to the open crown",
    title: "Spring is moving through the mature sakura.",
    detail: "Return buds and lantern blossom are gathering on the open crown.",
  },
  summer: {
    phrase: "a full summer canopy over the garden",
    title: "The mature sakura is holding a summer canopy.",
    detail: "Deep shade and evening gold are gathering in the living vase.",
  },
  autumn: {
    phrase: "autumn light in a thinning crown",
    title: "Autumn is moving through the mature sakura.",
    detail: "Turning leaves and quiet harvest light are gathering in the crown.",
  },
  winter: {
    phrase: "winter-quiet bark and held buds",
    title: "The mature sakura is resting in winter.",
    detail: "Held buds and frost-quiet roots are gathering without hurry.",
  },
};

export function seasonalCanopyCopy(
  growthUnits: number,
  localDay?: string,
): { title: string; detail: string; phrase: string } | null {
  const units = naturalCount(growthUnits);
  if (units < 192) return null;
  const season = gardenSeasonForLocalDay(localDay);
  return SEASONAL_CANOPY[season];
}

function naturalCount(value: number | undefined): number {
  return Number.isFinite(value) ? Math.max(0, Math.floor(value ?? 0)) : 0;
}

function countPhrase(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

/**
 * A short, neutral description for the synchronized DOM tree navigator.
 * It describes visible botanical structure without exposing reflection quality.
 */
export function describeTreeStage(
  stage: TreeStage,
  options: TreeDescriptionOptions = {},
): string {
  const memories = naturalCount(options.memoryCount);
  const branches = naturalCount(options.branchCount);
  const memoryPhrase = countPhrase(memories, "memory", "memories");

  switch (stage) {
    case "seed":
      return "Cherry stone resting beneath the soil.";
    case "sprout":
      return memories > 0
        ? `Cherry sprout with its first leaves and ${memoryPhrase}.`
        : "Cherry sprout with its first leaves.";
    case "sapling":
      return memories > 0
        ? `Young cherry sapling holding ${memoryPhrase}.`
        : "Young cherry sapling with an asymmetric stem.";
    case "young-tree":
      return branches > 0
        ? `Young sakura with ${countPhrase(branches, "branch", "branches")} and ${memoryPhrase}.`
        : `Young sakura holding ${memoryPhrase}.`;
    case "established":
      return branches > 0
        ? `Established sakura with ${countPhrase(branches, "branch", "branches")} and ${memoryPhrase}.`
        : `Established sakura holding ${memoryPhrase}.`;
    case "mature": {
      const seasonal = seasonalCanopyCopy(
        options.growthUnits ?? memories,
        options.localDay,
      );
      const canopy = seasonal
        ? ` Mature sakura with an open crown, ${seasonal.phrase}`
        : "Mature sakura with an open crown";
      if (branches > 0) {
        return `${canopy.trim()}, ${countPhrase(branches, "branch", "branches")}, and ${memoryPhrase}.`;
      }
      return `${canopy.trim()} and ${memoryPhrase}.`;
    }
  }
}

export function stageGrowthMessage(
  stage: TreeStage,
  options: { growthUnits?: number; localDay?: string } = {},
): {
  title: string;
  detail: string;
} {
  if (stage === "mature") {
    const seasonal = seasonalCanopyCopy(
      options.growthUnits ?? 0,
      options.localDay,
    );
    if (seasonal) {
      return { title: seasonal.title, detail: seasonal.detail };
    }
  }
  switch (stage) {
    case "seed":
      return {
        title: "A cherry stone rests in the garden.",
        detail: "Your reflection is safely held beneath the soil.",
      };
    case "sprout":
      return {
        title: "Your sakura has sprouted.",
        detail: "The first green of care is already on the stem.",
      };
    case "sapling":
      return {
        title: "A young sakura is taking shape.",
        detail: "Pink is beginning to gather where you paid attention.",
      };
    case "young-tree":
      return {
        title: "The sakura crown is opening.",
        detail: "Your reflection has taken its place in the living tree.",
      };
    case "established":
      return {
        title: "Blossoms have settled into the canopy.",
        detail: "Your reflection has deepened the living tree.",
      };
    case "mature":
      return {
        title: "A full sakura stands in bloom.",
        detail: "Your reflection has taken its place among the blossoms.",
      };
  }
}
