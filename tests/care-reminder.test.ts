import { describe, expect, it } from "vitest";
import {
  CARE_REMINDER_STORAGE_KEY,
  buildCareRitualIcs,
  gentleCareNoteCopy,
  millisecondsUntilNextNotice,
  readCareNotifyPreference,
  readGentleCareNoteEnabled,
  writeCareNotifyPreference,
  writeGentleCareNoteEnabled,
} from "../features/growth/careReminder";

function memoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    removeItem(key: string) {
      map.delete(key);
    },
  };
}

describe("gentle care note (no streak nag)", () => {
  it("reads disabled by default and persists opt-in only", () => {
    const storage = memoryStorage();
    expect(readGentleCareNoteEnabled(storage)).toBe(false);

    writeGentleCareNoteEnabled(true, storage);
    expect(storage.getItem(CARE_REMINDER_STORAGE_KEY)).toBe("1");
    expect(readGentleCareNoteEnabled(storage)).toBe(true);

    writeGentleCareNoteEnabled(false, storage);
    expect(storage.getItem(CARE_REMINDER_STORAGE_KEY)).toBeNull();
    expect(readGentleCareNoteEnabled(storage)).toBe(false);
  });

  it("shows calm copy only when opted in and today is still open", () => {
    expect(
      gentleCareNoteCopy({
        enabled: true,
        hasBegun: true,
        tendedToday: false,
      }),
    ).toMatch(/open to care/i);

    expect(
      gentleCareNoteCopy({
        enabled: false,
        hasBegun: true,
        tendedToday: false,
      }),
    ).toBeNull();

    expect(
      gentleCareNoteCopy({
        enabled: true,
        hasBegun: false,
        tendedToday: false,
      }),
    ).toBeNull();

    expect(
      gentleCareNoteCopy({
        enabled: true,
        hasBegun: true,
        tendedToday: true,
      }),
    ).toBeNull();

    expect(
      gentleCareNoteCopy({
        enabled: true,
        hasBegun: true,
        tendedToday: false,
        hasUnfinishedReflection: true,
      }),
    ).toBeNull();
  });

  it("never uses streak or failure language", () => {
    const copy = gentleCareNoteCopy({
      enabled: true,
      hasBegun: true,
      tendedToday: false,
    });
    expect(copy).toBeTruthy();
    expect(copy!.toLowerCase()).not.toMatch(/streak|missed|fail|guilt|xp|score/);
  });
});

describe("calendar ritual and browser notices", () => {
  it("builds a recurring local .ics with a link back to the garden", () => {
    const ics = buildCareRitualIcs({
      hour: 21,
      minute: 0,
      cadence: "daily",
      origin: "https://seed.example",
      now: new Date("2026-12-24T12:00:00"),
      uid: "care-ritual-test@seedjournal",
    });
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("RRULE:FREQ=DAILY");
    expect(ics).toContain("DTSTART:20261224T210000");
    expect(ics).toContain("https://seed.example/");
    expect(ics).toContain("A quiet hour with Seed Journal");
    expect(ics.toLowerCase()).not.toMatch(/streak|missed|fail|guilt/);

    const weekdays = buildCareRitualIcs({
      hour: 9,
      cadence: "weekdays",
      origin: "https://seed.example",
      now: new Date("2026-12-26T12:00:00"),
    });
    expect(weekdays).toContain("RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR");
    expect(weekdays).toContain("DTSTART:20261228T090000");
  });

  it("stores opt-in notice preferences and can pause without guilt copy", () => {
    const storage = memoryStorage();
    expect(readCareNotifyPreference(storage).enabled).toBe(false);
    writeCareNotifyPreference(
      { enabled: true, paused: false, hour: 21, minute: 0 },
      storage,
    );
    expect(readCareNotifyPreference(storage)).toEqual({
      enabled: true,
      paused: false,
      hour: 21,
      minute: 0,
    });
    writeCareNotifyPreference(
      { enabled: true, paused: true, hour: 21, minute: 0 },
      storage,
    );
    expect(readCareNotifyPreference(storage).paused).toBe(true);
    expect(
      millisecondsUntilNextNotice(readCareNotifyPreference(storage)),
    ).toBeNull();
    writeCareNotifyPreference(
      { enabled: false, paused: false, hour: 21, minute: 0 },
      storage,
    );
    expect(readCareNotifyPreference(storage).enabled).toBe(false);
  });
});
