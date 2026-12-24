import { describe, expect, it } from "vitest";
import {
  destinationAfterSignIn,
  safeNextPath,
  welcomePathFor,
} from "../lib/auth/safe-next";

describe("safe next redirects", () => {
  it("keeps in-app paths and rejects open redirects", () => {
    expect(safeNextPath("/settings")).toBe("/settings");
    expect(safeNextPath("/journal/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee")).toBe(
      "/journal/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    );
    expect(safeNextPath("/journal/new")).toBe("/journal/new");
    expect(safeNextPath("//evil.example")).toBeNull();
    expect(safeNextPath("https://evil.example")).toBeNull();
    expect(safeNextPath("/\\evil.example")).toBeNull();
    expect(safeNextPath("/%2f%2fevil.example")).toBeNull();
    expect(safeNextPath("/welcome")).toBeNull();
    expect(safeNextPath("settings")).toBeNull();
  });

  it("preserves a safe next path on the welcome redirect", () => {
    expect(welcomePathFor("/settings")).toBe("/welcome?next=%2Fsettings");
    expect(welcomePathFor("/journal/new")).toBe("/welcome?next=%2Fjournal%2Fnew");
    expect(welcomePathFor("/")).toBe("/welcome");
    expect(welcomePathFor("//evil.example")).toBe("/welcome");
  });

  it("returns to the deep link after sign-in", () => {
    expect(destinationAfterSignIn("/settings")).toBe("/settings");
    expect(destinationAfterSignIn("//evil.example")).toBe("/?arrive=1");
    expect(destinationAfterSignIn(null)).toBe("/?arrive=1");
  });
});
