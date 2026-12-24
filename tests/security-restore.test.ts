import { describe, expect, it } from "vitest";
import type { JournalEntryPayloadV1 } from "../lib/contracts";
import {
  decryptEntryPayload,
  encryptEntryPayload,
  wrapRawKey,
} from "../lib/crypto";
import { bytesToBase64 } from "../lib/crypto/encoding";
import { importVaultKeyFromBase64 } from "../lib/crypto/vault";
import { buildEncryptedArchive } from "../lib/storage/export";
import {
  parseEncryptedArchive,
  restoreEncryptedArchive,
} from "../lib/storage/restore";

const PASSPHRASE = "moonlit-garden-passphrase";
const ACCOUNT_A = "607e2179-6007-4ec8-863d-0fae83c07b24";
const ACCOUNT_B = "7c1d9e20-4b55-4a11-9c0e-2f6a1d8b90aa";
const ENTRY_ONE = "c303a753-78ab-4e39-bf68-b9651393c635";
const ENTRY_TWO = "a1b2c3d4-e5f6-4789-8abc-def012345678";

function payload(title: string, body: string): JournalEntryPayloadV1 {
  return {
    version: 1,
    kind: "entry",
    title,
    prompt: {
      id: "moment-1",
      libraryVersion: "1",
      category: "moment",
      renderedText: "What stayed with you today?",
    },
    body,
    threads: ["calm"],
    tags: [],
    seedInsight: "Make room for quiet.",
    ritual: {
      conciseBodyOverride: false,
      conciseFollowUpOverride: false,
    },
  };
}

describe("encrypted export and restore", () => {
  it("round-trips every entry after the original account is gone", async () => {
    const rawKeyA = crypto.getRandomValues(new Uint8Array(32));
    const rawKeyB = crypto.getRandomValues(new Uint8Array(32));
    const keyA = await importVaultKeyFromBase64(bytesToBase64(rawKeyA));
    const first = await encryptEntryPayload(
      keyA,
      ACCOUNT_A,
      payload("Rain", "The room went quiet."),
      {
        id: ENTRY_ONE,
        state: "complete",
        revision: 2,
        clientCreatedAt: 10,
        clientUpdatedAt: 20,
        completedAt: 20,
        localDay: "2026-12-01",
      },
    );
    const second = await encryptEntryPayload(
      keyA,
      ACCOUNT_A,
      payload("Morning", "Tea before the day began."),
      {
        id: ENTRY_TWO,
        state: "draft",
        revision: 1,
        clientCreatedAt: 30,
        clientUpdatedAt: 30,
      },
    );

    const archiveBlob = buildEncryptedArchive({
      accountId: ACCOUNT_A,
      tree: { rootSeed: "aabbccddeeff0011", algorithmVersion: 2 },
      vault: {
        ...(await wrapRawKey(bytesToBase64(rawKeyA), PASSPHRASE)),
        revision: 1,
      },
      entries: [
        { ...first, completionId: "11111111-1111-4111-8111-111111111111" },
        second,
      ],
      growthEvents: [
        {
          id: "22222222-2222-4222-8222-222222222222",
          sequence: 1,
          entryId: ENTRY_ONE,
          occurredAt: 20,
          localDate: "2026-12-01",
          kind: "memory_leaf",
          growthUnits: 1,
          seed: 42,
          sourceCompletionId: "11111111-1111-4111-8111-111111111111",
        },
      ],
    });
    const rawArchive = await archiveBlob.text();
    expect(parseEncryptedArchive(rawArchive).accountId).toBe(ACCOUNT_A);

    const restored = await restoreEncryptedArchive({
      raw: rawArchive,
      passphrase: PASSPHRASE,
      currentAccountId: ACCOUNT_B,
      currentDataKey: bytesToBase64(rawKeyB),
    });

    expect(restored.entries).toHaveLength(2);
    const keyB = await importVaultKeyFromBase64(bytesToBase64(rawKeyB));
    const opened = [];
    for (const envelope of restored.entries) {
      opened.push(await decryptEntryPayload(keyB, ACCOUNT_B, envelope));
    }
    expect(opened.map((entry) => entry.body).sort()).toEqual([
      "Tea before the day began.",
      "The room went quiet.",
    ]);
    await expect(
      decryptEntryPayload(keyB, ACCOUNT_A, restored.entries[0]!),
    ).rejects.toThrow("could not be decrypted");
  });

  it("rejects a wrong passphrase before any restore payload is built", async () => {
    const rawKey = crypto.getRandomValues(new Uint8Array(32));
    const archiveBlob = buildEncryptedArchive({
      accountId: ACCOUNT_A,
      tree: { rootSeed: "aabbccddeeff0011", algorithmVersion: 2 },
      vault: {
        ...(await wrapRawKey(bytesToBase64(rawKey), PASSPHRASE)),
        revision: 1,
      },
      entries: [],
      growthEvents: [],
    });
    await expect(
      restoreEncryptedArchive({
        raw: await archiveBlob.text(),
        passphrase: "this-is-not-the-passphrase",
        currentAccountId: ACCOUNT_B,
        currentDataKey: bytesToBase64(rawKey),
      }),
    ).rejects.toThrow("incorrect");
  });
});
