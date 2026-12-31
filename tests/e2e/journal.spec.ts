import {
  completeReflection,
  deleteOpenEntry,
  finishGrowthReveal,
  openArchive,
  signInWithPreviewKey,
  signOut,
} from "./support/app";
import { JOURNAL_BODY, JOURNAL_TAG } from "./support/env";
import { test, expect } from "./support/fixtures";

test.describe("journal ritual", () => {
  test("compose with tags and mood, save, grow, read, edit, and delete", async ({
    page,
    auditScreen,
  }) => {
    await signInWithPreviewKey(page);
    await auditScreen("home");

    await completeReflection(page);
    await auditScreen("growth reveal");
    await finishGrowthReveal(page);
    await auditScreen("home after growth");

    await openArchive(page);
    await auditScreen("archive list");
    await page.getByRole("button", { name: "Calendar" }).click();
    await expect(page.getByRole("button", { name: "Previous month" })).toBeVisible();
    await auditScreen("archive calendar");
    await page.getByRole("button", { name: "List" }).click();

    await page.getByPlaceholder("Search your journal").fill("quieter hour");
    await expect(page.locator(".sj-archive__row").first()).toBeVisible();
    await auditScreen("archive search");
    await page.getByRole("button", { name: "Clear search" }).click();
    await page.locator(".sj-archive__tag-select").selectOption(JOURNAL_TAG);
    await expect(page.locator(".sj-archive__row").first()).toBeVisible();
    await auditScreen("archive filters");

    await page.locator(".sj-archive__row").first().click();
    await expect(page.locator(".sj-entry-reader")).toBeVisible();
    await expect(page.getByText(JOURNAL_BODY)).toBeVisible();
    await auditScreen("entry reader");

    await page.getByRole("button", { name: "Edit" }).click();
    const editor = page.getByLabel("Journal entry");
    await editor.fill(`${JOURNAL_BODY} Edited under the same sakura.`);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Edited under the same sakura.")).toBeVisible({
      timeout: 20_000,
    });
    await auditScreen("entry edited");

    await deleteOpenEntry(page);
    await signOut(page);
  });
});
