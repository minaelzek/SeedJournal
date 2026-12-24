/**
 * Optional poetic mood check-in. Stored only inside the encrypted journal
 * payload — never as server-visible metadata.
 */

export const JOURNAL_MOODS = [
  "still",
  "heavy",
  "hopeful",
  "tender",
  "restless",
  "grateful",
] as const;

export type JournalMood = (typeof JOURNAL_MOODS)[number];

export const JOURNAL_MOOD_LABELS: Record<JournalMood, string> = {
  still: "Still",
  heavy: "Heavy",
  hopeful: "Hopeful",
  tender: "Tender",
  restless: "Restless",
  grateful: "Grateful",
};

export function isJournalMood(value: unknown): value is JournalMood {
  return (
    typeof value === "string" &&
    (JOURNAL_MOODS as readonly string[]).includes(value)
  );
}

export function journalMoodLabel(mood: JournalMood): string {
  return JOURNAL_MOOD_LABELS[mood];
}
