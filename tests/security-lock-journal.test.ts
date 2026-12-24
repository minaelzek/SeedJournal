import { describe, expect, it, vi } from "vitest";
import {
  completeInactivityLock,
  LOCK_SIGNOUT_WARNING,
} from "../features/app/lockJournal";

describe("inactivity lock", () => {
  it("clears plaintext even when server sign-out fails offline", async () => {
    const clearPlaintext = vi.fn();
    const rememberWarning = vi.fn();
    await completeInactivityLock({
      signOut: async () => {
        throw new Error("offline");
      },
      clearPlaintext,
      rememberWarning,
    });
    expect(clearPlaintext).toHaveBeenCalledTimes(1);
    expect(rememberWarning).toHaveBeenCalledWith(LOCK_SIGNOUT_WARNING);
  });

  it("clears plaintext after a successful server sign-out without a warning", async () => {
    const clearPlaintext = vi.fn();
    const rememberWarning = vi.fn();
    await completeInactivityLock({
      signOut: async () => true,
      clearPlaintext,
      rememberWarning,
    });
    expect(clearPlaintext).toHaveBeenCalledTimes(1);
    expect(rememberWarning).not.toHaveBeenCalled();
  });
});
