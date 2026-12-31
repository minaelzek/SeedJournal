import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("privacy and terms", () => {
  it("describes ciphertext, metadata, deletion, retention, and contact", async () => {
    const privacy = await readFile(
      new URL("../app/privacy/page.tsx", import.meta.url),
      "utf8",
    );
    expect(privacy).toContain("AES-256-GCM");
    expect(privacy).toContain("ciphertext");
    expect(privacy).toContain("timestamps");
    expect(privacy).toContain("wrap key");
    expect(privacy).toContain("30 days");
    expect(privacy).toContain("github.com/minaelzek/SeedJournal");
    expect(privacy).toContain("not a lock that even we cannot open");
    expect(privacy).toContain("preview");
  });

  it("keeps the terms honest about operator access and deletion", async () => {
    const terms = await readFile(
      new URL("../app/terms/page.tsx", import.meta.url),
      "utf8",
    );
    expect(terms).toContain("even the operator cannot");
    expect(terms).toContain("type DELETE");
    expect(terms).toContain("github.com/minaelzek/SeedJournal");
    expect(terms).toContain("30 days");
  });
});
