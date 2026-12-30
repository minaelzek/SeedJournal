import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  decryptEntryPayload,
  importVaultKeyFromBase64,
} from "../lib/crypto";
import type { EncryptedEntryEnvelope, JournalEntryPayloadV1 } from "../lib/contracts";

interface GoldenFixture {
  aad: string;
  accountId: string;
  rawKeyBase64: string;
  payload: JournalEntryPayloadV1;
  envelope: EncryptedEntryEnvelope;
}

const golden = JSON.parse(
  readFileSync(new URL("./fixtures/entry-aad-golden.json", import.meta.url), "utf8"),
) as GoldenFixture;

describe("entry AAD golden fixture", () => {
  it("keeps the v1 AAD label stable", () => {
    expect(golden.aad).toBe(
      `SeedJournal|entry|1|${golden.accountId}|${golden.envelope.id}|${golden.envelope.revision}`,
    );
  });

  it("decrypts the committed golden envelope for existing journals", async () => {
    const key = await importVaultKeyFromBase64(golden.rawKeyBase64);
    await expect(
      decryptEntryPayload(key, golden.accountId, golden.envelope),
    ).resolves.toEqual(golden.payload);
  });

  it("rejects the golden ciphertext when any AAD field changes", async () => {
    const key = await importVaultKeyFromBase64(golden.rawKeyBase64);
    await expect(
      decryptEntryPayload(key, golden.accountId, {
        ...golden.envelope,
        revision: golden.envelope.revision + 1,
      }),
    ).rejects.toThrow("could not be decrypted");
    await expect(
      decryptEntryPayload(key, "00000000-0000-4000-8000-000000000000", golden.envelope),
    ).rejects.toThrow("could not be decrypted");
  });
});
