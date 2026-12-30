import {
  completeReflection,
  completeWelcomeSandbox,
  finishGrowthReveal,
  openArchive,
  openSettings,
  openWelcome,
  resetPreviewGarden,
  signOut,
} from "./support/app";
import { test, expect } from "./support/fixtures";
import { freezeRuntime, prepareVisualPage } from "./support/ready";

test.describe("visual baselines", () => {
  test.describe.configure({ timeout: 300_000 });

  test("public screens", async ({ page }) => {
    await freezeRuntime(page);
    await openWelcome(page);
    await prepareVisualPage(page);
    await expect(page).toHaveScreenshot("welcome.png", {
      animations: "disabled",
      caret: "hide",
      fullPage: true,
    });

    await completeWelcomeSandbox(page);
    await prepareVisualPage(page);
    await expect(page).toHaveScreenshot("welcome-sandbox.png", {
      animations: "disabled",
      caret: "hide",
      fullPage: true,
    });

    await page.goto("/privacy");
    await prepareVisualPage(page);
    await expect(page).toHaveScreenshot("privacy.png", {
      animations: "disabled",
      fullPage: true,
    });

    await page.goto("/terms");
    await prepareVisualPage(page);
    await expect(page).toHaveScreenshot("terms.png", {
      animations: "disabled",
      fullPage: true,
    });

    await page.goto("/this-path-does-not-grow");
    await prepareVisualPage(page);
    await expect(page).toHaveScreenshot("not-found.png", {
      animations: "disabled",
      fullPage: true,
    });
  });

  test("signed-in screens", async ({ page }) => {
    await freezeRuntime(page);
    await resetPreviewGarden(page);
    await expect(
      page.getByRole("button", { name: "Begin a reflection" }),
    ).toBeVisible({ timeout: 30_000 });
    await prepareVisualPage(page);
    await expect(page).toHaveScreenshot("home.png", {
      animations: "disabled",
      caret: "hide",
      fullPage: true,
      maxDiffPixelRatio: 0.05,
      timeout: 30_000,
    });

    await completeReflection(page);
    await prepareVisualPage(page);
    await expect(page).toHaveScreenshot("growth-reveal.png", {
      animations: "disabled",
      fullPage: true,
      maxDiffPixelRatio: 0.05,
      timeout: 30_000,
    });
    await finishGrowthReveal(page);

    await openArchive(page);
    await prepareVisualPage(page);
    await expect(page).toHaveScreenshot("archive.png", {
      animations: "disabled",
      fullPage: false,
      mask: [page.locator(".sj-archive__row")],
      maxDiffPixelRatio: 0.06,
    });

    await page.locator(".sj-archive__row").first().click();
    await expect(page.locator(".sj-entry-reader")).toBeVisible();
    await prepareVisualPage(page);
    await expect(page.locator(".sj-entry-reader__header")).toHaveScreenshot(
      "reader-header.png",
      { animations: "disabled" },
    );
    await page.getByRole("button", { name: "Return to your sakura" }).click();
    await expect(page.locator("main.sj-home")).toBeVisible();

    await openSettings(page);
    await prepareVisualPage(page);
    await expect(page).toHaveScreenshot("settings.png", {
      animations: "disabled",
      fullPage: true,
    });

    await page.getByRole("button", { name: "Return to garden" }).click();
    await openArchive(page);
    await page.locator(".sj-archive__row").first().click();
    await page.getByRole("button", { name: "Delete entry" }).click();
    await page.getByRole("button", { name: "Delete entry" }).last().click();
    await signOut(page);
  });
});
