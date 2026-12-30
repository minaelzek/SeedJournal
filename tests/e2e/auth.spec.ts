import { openWelcome, signInWithPreviewKey, signOut } from "./support/app";
import { test, expect } from "./support/fixtures";

test.describe("preview-key sign-in", () => {
  test("rejects a wrong key and opens the shared garden with the configured key", async ({
    page,
    auditScreen,
  }) => {
    await openWelcome(page);
    const preview = page.getByLabel("Test journal key");
    const openGarden = page.getByRole("button", { name: "Open a test journal" });
    await expect(preview).toBeVisible();
    await expect(async () => {
      await preview.fill("definitely-not-the-preview-key");
      await expect(openGarden).toBeEnabled({ timeout: 1_500 });
    }).toPass({ timeout: 20_000 });
    await openGarden.click();
    await expect(page.getByRole("alert")).toHaveText(
      "That test journal key was not accepted.",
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
