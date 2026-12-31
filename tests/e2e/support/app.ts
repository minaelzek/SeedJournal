import { expect, type Page } from "@playwright/test";
import { JOURNAL_BODY, JOURNAL_TAG, PREVIEW_KEY } from "./env";

export async function openWelcome(page: Page): Promise<void> {
  await expect(async () => {
    await page.goto("/welcome", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("heading", { name: "Write. Be met. Watch it bloom." }),
    ).toBeVisible({ timeout: 10_000 });
  }).toPass({ timeout: 30_000 });
}

async function fillUntilEnabled(
  page: Page,
  fieldName: string,
  value: string,
  buttonName: string,
): Promise<void> {
  const field = page.getByLabel(fieldName);
  const button = page.getByRole("button", { name: buttonName });
  await expect(field).toBeVisible();
  await expect(async () => {
    await field.fill(value);
    await expect(button).toBeEnabled({ timeout: 1_500 });
  }).toPass({ timeout: 20_000 });
}

export async function completeWelcomeSandbox(page: Page): Promise<void> {
  await fillUntilEnabled(
    page,
    "Try a quiet line",
    "Today I noticed a quieter hour after the rain.",
    "See the follow-up",
  );
  // This control reveals in-page copy. Do not wait for a navigation that
  // the service worker can leave pending after the click.
  await page.getByRole("button", { name: "See the follow-up" }).click({
    noWaitAfter: true,
  });
  await expect(page.getByText("A memory petal opened.")).toBeVisible();
}

export async function signInWithPreviewKey(
  page: Page,
  key = PREVIEW_KEY,
): Promise<void> {
  await openWelcome(page);
  await fillUntilEnabled(page, "Test journal key", key, "Open a test journal");
  await page.getByRole("button", { name: "Open a test journal" }).click();
  await expect(page.locator("main.sj-home")).toBeVisible({ timeout: 60_000 });
}

export async function beginReflection(page: Page): Promise<void> {
  const begin = page
    .getByRole("button", {
      name: /Begin a reflection|Care for the sakura|Care for the tree|Continue reflection|Write another page/,
    })
    .first();
  await begin.click();
  await expect(page.getByLabel("Journal entry")).toBeVisible({ timeout: 20_000 });
}

export async function composeAndSave(
  page: Page,
  body = JOURNAL_BODY,
): Promise<void> {
  await beginReflection(page);
  await page.locator(".sj-converse__details-toggle").click();
  await page.getByRole("button", { name: "Hopeful", exact: true }).click();
  const tag = page.getByPlaceholder("Add a tag");
  await tag.fill(JOURNAL_TAG);
  await tag.press("Enter");
  await expect(page.getByRole("button", { name: `Remove tag ${JOURNAL_TAG}` })).toBeVisible();
  const entry = page.getByLabel("Journal entry");
  await entry.fill(body);
  await expect(page.locator('[role="status"]').filter({ hasText: /^Saved$/ })).toBeVisible({
    timeout: 20_000,
  });
}

export async function completeReflection(
  page: Page,
  body = JOURNAL_BODY,
): Promise<void> {
  await composeAndSave(page, body);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator("#sj-converse-ask")).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "Leave with the tree" }).click();
  await expect(page.getByRole("button", { name: "Continue" })).toBeVisible({
    timeout: 30_000,
  });
}

export async function finishGrowthReveal(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.locator("main.sj-home")).toBeVisible({ timeout: 30_000 });
}

export async function openArchive(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Open journal archive" }).click();
  await expect(page.getByRole("heading", { name: "Journal" })).toBeVisible();
}

export async function openSettings(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Open settings" }).click();
  await expect(page.getByRole("heading", { name: "Journal settings" })).toBeVisible();
}

export async function signOut(page: Page): Promise<void> {
  const welcome = page.getByRole("heading", {
    name: "Write. Be met. Watch it bloom.",
  });
  await page.getByRole("button", { name: "Sign out" }).click({ noWaitAfter: true });
  try {
    await expect(welcome).toBeVisible({ timeout: 20_000 });
  } catch {
    await page.goto("/welcome", { waitUntil: "domcontentloaded" });
    await expect(welcome).toBeVisible({ timeout: 30_000 });
  }
}

export async function resetPreviewGarden(page: Page): Promise<void> {
  await signInWithPreviewKey(page);
  await page.evaluate(async () => {
    const csrfResponse = await fetch("/api/auth/csrf", { cache: "no-store" });
    const csrf = (await csrfResponse.json()) as { csrfToken?: string };
    if (!csrf.csrfToken) throw new Error("csrf");
    const response = await fetch("/api/account", {
      method: "DELETE",
      credentials: "same-origin",
      headers: {
        "content-type": "application/json",
        "x-seedjournal-csrf": csrf.csrfToken,
      },
      body: JSON.stringify({ confirmation: "DELETE" }),
    });
    if (!response.ok) throw new Error("reset");
  });
  await signInWithPreviewKey(page);
}

export async function deleteOpenEntry(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Delete entry" }).click();
  await page.getByRole("button", { name: "Delete entry" }).last().click();
  await expect(page.locator("main.sj-home")).toBeVisible({ timeout: 20_000 });
}
