import { describe, expect, it } from "vitest";
import type { DecryptedJournalEntry } from "../features/journal/types";
import {
  buildArchiveCalendarMonth,
  groupEntriesByLocalDay,
} from "../features/archive/calendar";

function entry(
  id: string,
  localDay: string,
  extras: Partial<DecryptedJournalEntry["payload"]> = {},
): DecryptedJournalEntry {
  return {
    id,
    localDay,
    createdAt: Date.parse(`${localDay}T12:00:00`),
    updatedAt: Date.parse(`${localDay}T12:00:00`),
    completedAt: Date.parse(`${localDay}T12:00:00`),
    payload: {
      version: 1,
      kind: "entry",
      title: "",
      prompt: {
        id: `prompt-${id}`,
        libraryVersion: "1",
        category: "open",
        renderedText: "A prompt",
      },
      body: `Body ${id}`,
      threads: [],
      tags: [],
      seedInsight: "",
      ritual: {
        conciseBodyOverride: false,
        conciseFollowUpOverride: false,
      },
      ...extras,
    },
  };
}

describe("archive calendar timeline", () => {
  it("groups memories by local day and marks return buds and on-this-day", () => {
    const entries = [
      entry("today", "2026-12-24"),
      entry("past", "2025-12-24"),
      entry("bud", "2026-12-20", {
        returnBud: { dueLocalDay: "2026-12-25", state: "waiting" },
      }),
    ];
    const grouped = groupEntriesByLocalDay(entries);
    expect(grouped.get("2026-12-24")?.[0]?.id).toBe("today");

    const month = buildArchiveCalendarMonth({
      year: 2026,
      month: 12,
      entries,
      todayLocalDay: "2026-12-24",
    });
    const days = month.weeks.flat();
    const christmasEve = days.find((day) => day.localDay === "2026-12-24");
    const christmas = days.find((day) => day.localDay === "2026-12-25");
    expect(christmasEve?.entries).toHaveLength(1);
    expect(christmasEve?.isToday).toBe(true);
    expect(christmasEve?.isOnThisDay).toBe(false);
    expect(christmas?.hasReturnBud).toBe(true);
    expect(month.weeks.every((week) => week.length === 7)).toBe(true);
  });
});
