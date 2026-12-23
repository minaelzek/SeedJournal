import { afterEach, describe, expect, it } from "vitest";
import { labSurfacesEnabled } from "../lib/lab-surfaces";

const originalNodeEnv = process.env.NODE_ENV;
const originalLabFlag = process.env.SEED_JOURNAL_LAB;
const mutableEnv = process.env as Record<string, string | undefined>;

afterEach(() => {
  if (originalNodeEnv === undefined) {
    delete mutableEnv.NODE_ENV;
  } else {
    mutableEnv.NODE_ENV = originalNodeEnv;
  }
  if (originalLabFlag === undefined) {
    delete mutableEnv.SEED_JOURNAL_LAB;
  } else {
    mutableEnv.SEED_JOURNAL_LAB = originalLabFlag;
  }
});

describe("lab surface gating", () => {
  it("keeps diagnostic labs available outside production", () => {
    mutableEnv.NODE_ENV = "development";
    delete mutableEnv.SEED_JOURNAL_LAB;
    expect(labSurfacesEnabled()).toBe(true);
  });

  it("hides diagnostic labs in production unless explicitly enabled", () => {
    mutableEnv.NODE_ENV = "production";
    delete mutableEnv.SEED_JOURNAL_LAB;
    expect(labSurfacesEnabled()).toBe(false);

    mutableEnv.SEED_JOURNAL_LAB = "1";
    expect(labSurfacesEnabled()).toBe(true);
  });
});
