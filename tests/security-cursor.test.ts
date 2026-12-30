import { describe, expect, it } from "vitest";
import {
  decodeEntryCursor,
  encodeEntryCursor,
} from "../app/api/_shared/data";

const ENTRY_ID = "c303a753-78ab-4e39-bf68-b9651393c635";

describe("entry cursors", () => {
  it("round-trips a timestamp and UUID", () => {
    const encoded = encodeEntryCursor(1_700_000_000_000, ENTRY_ID);
    expect(decodeEntryCursor(encoded)).toEqual({
      updatedAt: 1_700_000_000_000,
      id: ENTRY_ID,
    });
  });

  it("rejects a cursor whose id is not a UUID", () => {
    const encoded = encodeEntryCursor(10, "not-a-uuid");
    expect(decodeEntryCursor(encoded)).toBeNull();
  });

  it("rejects an oversized cursor before decoding", () => {
    expect(decodeEntryCursor("a".repeat(300))).toBeNull();
  });
});
