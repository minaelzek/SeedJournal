import { openWelcome, signInWithPreviewKey, signOut } from "./support/app";
import { test, expect } from "./support/fixtures";

test.describe("preview-key sign-in", () => {
  test("rejects a wrong key and opens the shared garden with the configured key", async ({
    page,
    auditScreen,
  }) => {
    await openWelcome(page);
    await page.getByLabel("Test journal key").fill("definitely-not-the-preview-key");
    await page.getByRole("button", { name: "Open a test journal" }).click();
    await expect(page.getByRole("alert")).toHaveText(
      "That test garden key was not accepted.",
      { timeout: 30_000 },
    );
    await auditScreen("preview key rejected");

    await signInWithPreviewKey(page);
    await expect(page.getByText("Preview mode is on.")).toBeVisible();
    await auditScreen("home after preview sign-in");
    await signOut(page);
    await auditScreen("welcome after sign out");
  });
});
