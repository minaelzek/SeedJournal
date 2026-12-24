"use client";

import type { JournalMood } from "@/lib/contracts";
import { JOURNAL_MOOD_LABELS, JOURNAL_MOODS } from "./mood";

export function MoodCheckIn({
  value,
  onChange,
  compact = false,
}: {
  value?: JournalMood;
  onChange: (mood: JournalMood | undefined) => void;
  compact?: boolean;
}) {
  return (
    <fieldset className={compact ? "sj-mood sj-mood--compact" : "sj-mood"}>
      <legend>How is the weather in you? Optional.</legend>
      <div className="sj-mood__choices" role="group" aria-label="Optional mood">
        {JOURNAL_MOODS.map((mood) => {
          const selected = value === mood;
          return (
            <button
              key={mood}
              type="button"
              className="sj-mood__choice"
              aria-pressed={selected}
              onClick={() => onChange(selected ? undefined : mood)}
            >
              {JOURNAL_MOOD_LABELS[mood]}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
