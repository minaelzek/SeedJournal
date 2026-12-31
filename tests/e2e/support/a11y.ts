import { createRequire } from "node:module";
import type { Page } from "@playwright/test";

const require = createRequire(import.meta.url);
const axePath = require.resolve("axe-core/axe.min.js");

export async function assertNoAxeViolations(
  page: Page,
  screenName: string,
): Promise<void> {
  await page.evaluate(async () => {
    const animations = document.getAnimations().filter((animation) => {
      const timing = animation.effect?.getTiming();
      return timing?.iterations !== Infinity;
    });
    await Promise.all(
      animations.map((animation) => animation.finished.catch(() => undefined)),
    );
  });
  if (!(await page.evaluate(() => Boolean((window as Window & { axe?: unknown }).axe)))) {
    await page.addScriptTag({ path: axePath });
  }
  const result = await page.evaluate(async () => {
    const axe = (
      window as unknown as {
        axe: {
          run: (
            context: Document,
            options: { resultTypes: string[] },
          ) => Promise<{
            violations: Array<{
              id: string;
              impact?: string;
              help: string;
              nodes: Array<{ target: string[] }>;
            }>;
          }>;
        };
      }
    ).axe;
    return axe.run(document, { resultTypes: ["violations"] });
  });
  if (result.violations.length > 0) {
    const detail = result.violations
      .map(
        (violation) =>
          `${violation.id} (${violation.impact ?? "unknown"}): ${violation.help} :: ${violation.nodes
            .map((node) => node.target.join(" "))
            .join("; ")}`,
      )
      .join(" | ");
    throw new Error(`${screenName} has accessibility violations: ${detail}`);
  }
}
