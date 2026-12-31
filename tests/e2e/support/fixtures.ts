import { test as base, expect } from "@playwright/test";
import { assertNoAxeViolations } from "./a11y";
import { assertReleaseGuidelines } from "./guidelines";
import { attachHygiene, assertHygiene, type HygieneState } from "./hygiene";

export const test = base.extend<{
  hygiene: HygieneState;
  auditScreen: (name: string) => Promise<void>;
}>({
  hygiene: async ({ page }, provide) => {
    const state = attachHygiene(page);
    await provide(state);
  },
  auditScreen: async ({ page, hygiene }, provide, testInfo) => {
    await provide(async (name: string) => {
      const mobile = testInfo.project.name.includes("mobile");
      await assertNoAxeViolations(page, name);
      await assertReleaseGuidelines(page, name, { mobile });
      assertHygiene(hygiene, name);
    });
  },
});

export { expect };
