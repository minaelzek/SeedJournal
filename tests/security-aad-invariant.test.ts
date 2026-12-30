import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("entry AAD invariant", () => {
  it("keeps the frozen SeedJournal entry AAD format", async () => {
    const source = await readFile(
      new URL("../lib/crypto/entries.ts", import.meta.url),
      "utf8",
    );
    expect(source).toContain(
      "`SeedJournal|entry|1|${accountId}|${entryId}|${revision}`",
    );
  });
});
