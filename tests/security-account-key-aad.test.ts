import { describe, expect, it, vi } from "vitest";

vi.mock("cloudflare:workers", () => ({
  env: {},
}));
vi.mock("@/db", () => ({
  getDb: () => ({}),
}));

import {
  accountKeyAadV1,
  accountKeyAadV2,
} from "../lib/auth/account-key";

describe("account key wrapping AAD", () => {
  it("binds the account id into v2 wrapping and keeps the v1 label for fallback", () => {
    expect(new TextDecoder().decode(accountKeyAadV1())).toBe(
      "SeedJournal|account-key|1",
    );
    expect(new TextDecoder().decode(accountKeyAadV2("acct-1"))).toBe(
      "SeedJournal|account-key|2|acct-1",
    );
    expect(new TextDecoder().decode(accountKeyAadV2("acct-2"))).not.toBe(
      "SeedJournal|account-key|2|acct-1",
    );
  });
});
