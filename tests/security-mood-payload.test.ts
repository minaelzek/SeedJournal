import { describe, expect, it } from "vitest";
import type { JournalEntryPayloadV1 } from "../lib/contracts";
import {
  createVault,
  decryptEntryPayload,
  encryptEntryPayload,
} from "../lib/crypto";
import {
  createRitualState,
  ritualReducer,
} from "../features/journal/ritual-machine";
import { isJournalMood } from "../features/journal/mood";

const PASSPHRASE = "moonlit-garden-passphrase";
const ACCOUNT_ID = "607e2179-6007-4ec8-863d-0fae83c07b24";
const ENTRY_ID = "c303a753-78ab-4e39-bf68-b9651393c635";

function basePayload(
  extras: Partial<JournalEntryPayloadV1> = {},
): JournalEntryPayloadV1 {
  return {
    version: 1,
    kind: "entry",
    title: "A quiet evening",
    prompt: {
      id: "opening.v1.moment.1",
      libraryVersion: "1",
      category: "moment",
      renderedText: "What stayed with you today?",
    },
    body: "I noticed how calm the room became after the rain.",
    threads: ["calm"],
    tags: [],
    seedInsight: "Make room for quiet.",
    ritual: {
      conciseBodyOverride: false,
      conciseFollowUpOverride: false,
    },
    ...extras,
  };
}

describe("encrypted optional mood", () => {
  it("round-trips a mood inside the encrypted payload", async () => {
    const created = await createVault(PASSPHRASE);
    const envelope = await encryptEntryPayload(
      created.vaultKey,
      ACCOUNT_ID,
      basePayload({ mood: "hopeful" }),
      {
        id: ENTRY_ID,
        state: "complete",
        revision: 1,
        clientCreatedAt: 1_725_000_000_000,
        clientUpdatedAt: 1_725_000_000_000,
        completedAt: 1_725_000_000_000,
        localDay: "2026-12-24",
      },
    );
    expect(envelope.ciphertext).not.toMatch(/hopeful/);
    const opened = await decryptEntryPayload(
      created.vaultKey,
      ACCOUNT_ID,
      envelope,
    );
    expect(opened.mood).toBe("hopeful");
  });

  it("decrypts older entries that never stored a mood", async () => {
    const created = await createVault(PASSPHRASE);
    const envelope = await encryptEntryPayload(
      created.vaultKey,
      ACCOUNT_ID,
      basePayload(),
      {
        id: ENTRY_ID,
        state: "draft",
        revision: 1,
        clientCreatedAt: 1_725_000_000_000,
        clientUpdatedAt: 1_725_000_000_000,
      },
    );
    const opened = await decryptEntryPayload(
      created.vaultKey,
      ACCOUNT_ID,
      envelope,
    );
    expect(opened.mood).toBeUndefined();
    expect(opened.body).toMatch(/rain/);
  });

  it("lets the ritual set and clear an optional mood", () => {
    expect(isJournalMood("tender")).toBe(true);
    expect(isJournalMood("anxious")).toBe(false);
    let state = createRitualState({
      entryId: "entry-mood",
      localDay: "2026-12-24",
    });
    state = ritualReducer(state, { type: "set-mood", mood: "still" });
    expect(state.entry.mood).toBe("still");
    state = ritualReducer(state, { type: "set-mood", mood: undefined });
    expect(state.entry.mood).toBeUndefined();
  });
});
