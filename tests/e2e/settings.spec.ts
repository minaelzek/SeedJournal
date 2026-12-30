import {
  openSettings,
  signInWithPreviewKey,
  signOut,
} from "./support/app";
import { test, expect } from "./support/fixtures";

test.describe("settings", () => {
  test("care note preference persists across reload", async ({
    page,
    auditScreen,
  }) => {
    await signInWithPreviewKey(page);
    await openSettings(page);
    await auditScreen("settings");

    const toggle = page.getByLabel("Show a gentle care note on home");
    const initiallyChecked = await toggle.isChecked();
    await toggle.click();
    await expect(toggle).toBeChecked({ checked: !initiallyChecked });

    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Journal settings" })).toBeVisible({
      timeout: 60_000,
    });
    await expect(page.getByLabel("Show a gentle care note on home")).toBeChecked({
      checked: !initiallyChecked,
    });

    await page.getByLabel("Show a gentle care note on home").click();
    await page.getByRole("button", { name: "Return to garden" }).click();
    await signOut(page);
  });
});
