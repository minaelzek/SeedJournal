import type { Page } from "@playwright/test";
import { FROZEN_NOW } from "./env";

export async function freezeRuntime(page: Page): Promise<void> {
  await page.addInitScript((iso) => {
    const frozen = new Date(iso).valueOf();
    Date.now = () => frozen;
    const OriginalDate = Date;
    class FrozenDate extends OriginalDate {
      constructor(...args: unknown[]) {
        if (args.length === 0) {
          super(frozen);
          return;
        }
        super(...(args as ConstructorParameters<typeof Date>));
      }
      static now() {
        return frozen;
      }
    }
    // Keep Date.parse / UTC available.
    FrozenDate.parse = OriginalDate.parse;
    FrozenDate.UTC = OriginalDate.UTC;
    window.Date = FrozenDate as DateConstructor;

    let seed = 0x5eed1234;
    Math.random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
  }, FROZEN_NOW.toISOString());
}

export async function waitForIdle(page: Page): Promise<void> {
  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
    const animations = document.getAnimations().filter((animation) => {
      const timing = animation.effect?.getTiming();
      return timing?.iterations !== Infinity;
    });
    await Promise.all(
      animations.map((animation) => animation.finished.catch(() => undefined)),
    );
  });
  await page.waitForTimeout(150);
}

export async function prepareVisualPage(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await waitForIdle(page);
}
