/**
 * Overnight companion presence — named next growth, and sleep (never wilt).
 * Pure copy helpers; no streak or absence-shame language.
 */

export interface NamedGrowthPreview {
  label: string;
  description: string;
}

export interface AbsenceSleep {
  sleeping: boolean;
  dew: boolean;
}

interface Milestone {
  at: number;
  label: string;
  description: string;
}

function preview(label: string, description: string): NamedGrowthPreview {
  return { label, description };
}

const WEEK_ONE: readonly Milestone[] = [
  {
    at: 0,
    label: "A cherry stone is waiting to open.",
    description: "The first honest page will wake the stone.",
  },
  {
    at: 1,
    label: "A second shoot is opening.",
    description: "Another tender stem is gathering beside the first.",
  },
  {
    at: 2,
    label: "Another lateral is reaching out.",
    description: "A new lateral is gathering from the living stem.",
  },
  {
    at: 3,
    label: "A third shoot is lengthening.",
    description: "A third tender shoot is gathering along the stem.",
  },
  {
    at: 4,
    label: "The stem is taking on more pink life.",
    description: "Pink is gathering along the lengthening stem.",
  },
  {
    at: 7,
    label: "The sprout is still lengthening.",
    description: "The sprout is still reaching, quiet and green.",
  },
  {
    at: 11,
    label: "A sapling whip is rising.",
    description: "The next chapter is a single sapling whip.",
  },
];

const SAPLING_MILESTONES: readonly Milestone[] = [
  {
    at: 12,
    label: "A first lantern bud is forming.",
    description: "A small lantern bud is gathering on the young whip.",
  },
  {
    at: 18,
    label: "Rain-washed bark is settling in.",
    description: "The bark is gathering a quieter, rain-washed grain.",
  },
  {
    at: 24,
    label: "A spring breeze is moving through.",
    description: "A light spring breeze is gathering through the young stem.",
  },
  {
    at: 30,
    label: "Twilight petals are opening.",
    description: "Twilight petals are gathering where the whip first opened.",
  },
  {
    at: 36,
    label: "Quiet moss is settling at the root.",
    description: "Quiet moss is gathering at the root of the sapling.",
  },
  {
    at: 42,
    label: "Inner shade is deepening.",
    description: "A first inner shade is gathering under the lengthening stem.",
  },
  {
    at: 47,
    label: "An open V is taking shape.",
    description: "Two unequal leaders are gathering into an open V.",
  },
];

const YOUNG_TREE_MILESTONES: readonly Milestone[] = [
  {
    at: 48,
    label: "Low lanterns are lighting the V.",
    description: "Low lantern buds are gathering along the opening V.",
  },
  {
    at: 54,
    label: "Rain-dark leaders are steadying.",
    description: "The two leaders are gathering a rain-dark, living grain.",
  },
  {
    at: 60,
    label: "Summer air is warming the crown.",
    description: "Warmer air is gathering in the open V of the crown.",
  },
  {
    at: 66,
    label: "Evening light is resting on new wood.",
    description: "Evening light is gathering on the new wood.",
  },
  {
    at: 72,
    label: "A second canopy pocket is opening.",
    description: "A second pocket of canopy is gathering beside the first.",
  },
  {
    at: 78,
    label: "Remembering bark is keeping the rain.",
    description: "The bark is gathering the memory of earlier rain.",
  },
  {
    at: 84,
    label: "Forked petals are filling the quiet fork.",
    description: "Petals are gathering in the quiet fork of the leaders.",
  },
  {
    at: 90,
    label: "A wider crown is easing outward.",
    description: "The crown is gathering a little more width, without hurry.",
  },
  {
    at: 95,
    label: "A low sweeping bough is reaching down.",
    description: "A low sweeping bough is gathering at the established crown.",
  },
];

const ESTABLISHED_MILESTONES: readonly Milestone[] = [
  {
    at: 96,
    label: "Lanterns are lighting the low bough.",
    description: "Lantern buds are gathering along the low sweeping bough.",
  },
  {
    at: 102,
    label: "Washed bark is keeping the rain color.",
    description: "The established bark is gathering a washed, quieter color.",
  },
  {
    at: 108,
    label: "A slower spring breeze is moving through.",
    description: "A slower breeze is gathering through the widening crown.",
  },
  {
    at: 114,
    label: "Twilight is moving through the canopy.",
    description: "Twilight is gathering in the spaces of the canopy.",
  },
  {
    at: 120,
    label: "Settled blossom clusters are holding.",
    description: "Blossom clusters are gathering into a calmer canopy.",
  },
  {
    at: 126,
    label: "Green shade is deepening underneath.",
    description: "Green shade is gathering under the established crown.",
  },
  {
    at: 132,
    label: "An inner garden is opening in the shade.",
    description: "An inner garden is gathering in the shade of the tree.",
  },
  {
    at: 138,
    label: "Weathered roots are holding steadier.",
    description: "The roots are gathering a steadier hold on the weather.",
  },
  {
    at: 144,
    label: "Petals are returning after the heat.",
    description: "Petals are gathering again after the first long heat.",
  },
  {
    at: 150,
    label: "Late light is resting on the leaders.",
    description: "Late light is gathering on the two living leaders.",
  },
  {
    at: 156,
    label: "A keeping canopy is learning to hold.",
    description: "The canopy is gathering the habit of keeping company.",
  },
  {
    at: 162,
    label: "An autumn hush is settling in.",
    description: "An autumn hush is gathering in the leaves.",
  },
  {
    at: 168,
    label: "A deeper ring of bark is forming.",
    description: "A deeper ring of bark is gathering around the trunk.",
  },
  {
    at: 174,
    label: "Winter-ready buds are waiting quietly.",
    description: "Winter-ready buds are gathering without closing the garden.",
  },
  {
    at: 180,
    label: "The vase is beginning to gather.",
    description: "The open vase of the mature crown is beginning to gather.",
  },
  {
    at: 186,
    label: "A last gathering before the vase.",
    description: "The crown is gathering one last quiet width before the vase.",
  },
  {
    at: 191,
    label: "The mature vase is opening its crown.",
    description: "The mature vase is gathering its open crown.",
  },
];

const SEASONAL_CYCLE: ReadonlyArray<{
  season: "spring" | "summer" | "autumn" | "winter";
  beats: ReadonlyArray<{ label: string; description: string }>;
}> = [
  {
    season: "spring",
    beats: [
      {
        label: "Return buds are waking for spring.",
        description: "Return buds are gathering for another spring of care.",
      },
      {
        label: "Lantern blossom is lighting the crown.",
        description: "Lantern blossom is gathering along the mature crown.",
      },
      {
        label: "Petal weather is moving through the vase.",
        description: "A light petal weather is gathering through the vase.",
      },
      {
        label: "Green after bloom is settling under the crown.",
        description: "Green after bloom is gathering under the open crown.",
      },
    ],
  },
  {
    season: "summer",
    beats: [
      {
        label: "A full summer canopy is shading the garden.",
        description: "A full summer canopy is gathering over the garden.",
      },
      {
        label: "Deep, kind shade is settling underneath.",
        description: "Deep, kind shade is gathering under the mature tree.",
      },
      {
        label: "Evening gold is resting on the leaves.",
        description: "Evening gold is gathering on the summer leaves.",
      },
      {
        label: "Slow rain is quieting the canopy.",
        description: "Slow rain is gathering in the quiet of the canopy.",
      },
    ],
  },
  {
    season: "autumn",
    beats: [
      {
        label: "A first turning leaf is showing at the edge.",
        description: "A first turning leaf is gathering at the edge of the crown.",
      },
      {
        label: "Quiet harvest light is moving through.",
        description: "Quiet harvest light is gathering through the thinning leaves.",
      },
      {
        label: "A thinner crown is clearing for autumn.",
        description: "The crown is gathering a thinner, clearer autumn shape.",
      },
      {
        label: "A last warm petal is holding on.",
        description: "A last warm petal is gathering before the cooler months.",
      },
    ],
  },
  {
    season: "winter",
    beats: [
      {
        label: "Resting bark is keeping its winter grain.",
        description: "Resting bark is gathering its winter grain.",
      },
      {
        label: "Held buds are waiting without hurry.",
        description: "Held buds are gathering, waiting without hurry.",
      },
      {
        label: "Frost-quiet roots are resting underneath.",
        description: "Frost-quiet roots are gathering under the resting tree.",
      },
      {
        label: "Waiting stone-light is keeping the next spring.",
        description: "A waiting stone-light is gathering for the next spring.",
      },
    ],
  },
];

const ALL_PRE_MATURE: readonly Milestone[] = [
  ...WEEK_ONE,
  ...SAPLING_MILESTONES,
  ...YOUNG_TREE_MILESTONES,
  ...ESTABLISHED_MILESTONES,
];

export function seasonForLocalDay(
  localDay?: string,
): "spring" | "summer" | "autumn" | "winter" {
  const month = localDay && /^\d{4}-\d{2}-\d{2}$/u.test(localDay)
    ? Number(localDay.slice(5, 7))
    : new Date().getMonth() + 1;
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

function postMaturePreview(
  count: number,
  localDay?: string,
): NamedGrowthPreview {
  const season = seasonForLocalDay(localDay);
  const cycle = SEASONAL_CYCLE.find((item) => item.season === season) ?? SEASONAL_CYCLE[0];
  const years = Math.floor((count - 192) / 24) + 1;
  const beatIndex = Math.floor(((count - 192) % 24) / 6) % cycle.beats.length;
  const beat = cycle.beats[beatIndex];
  const yearPhrase =
    years <= 1 ? "this season" : `season ${years} of the mature garden`;
  return preview(
    beat.label,
    `${beat.description} The living vase is still changing with ${yearPhrase}.`,
  );
}

/**
 * Week-one named previews, chapter-gate teases, mid-chapter botanical
 * micro-milestones, and post-mature seasonal blossom cycles.
 */
export function nextNamedGrowth(
  journalCount: number,
  localDay?: string,
): NamedGrowthPreview | null {
  const count = Number.isFinite(journalCount)
    ? Math.max(0, Math.floor(journalCount))
    : 0;

  if (count >= 192) {
    return postMaturePreview(count, localDay);
  }

  if (count === 0) {
    const first = ALL_PRE_MATURE[0];
    return preview(first.label, first.description);
  }

  const upcoming = ALL_PRE_MATURE.find((milestone) => milestone.at > count);
  if (upcoming) {
    return preview(upcoming.label, upcoming.description);
  }

  const last = ALL_PRE_MATURE[ALL_PRE_MATURE.length - 1];
  return preview(last.label, last.description);
}

/**
 * Absence is sleep, not wilt. Dew gathers on an open day after the companion
 * has begun — never a mark against the person who did not write.
 */
export function absenceSleep(input: {
  tendedToday: boolean;
  hasBegun: boolean;
}): AbsenceSleep {
  const resting = input.hasBegun && !input.tendedToday;
  return { sleeping: resting, dew: resting };
}
