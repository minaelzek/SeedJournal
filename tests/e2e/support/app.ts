import { expect, type Page } from "@playwright/test";
import { JOURNAL_BODY, JOURNAL_TAG, PREVIEW_KEY } from "./env";

export async function openWelcome(page: Page): Promise<void> {
  try {
    await page.goto("/welcome", {
      waitUntil: "domcontentloaded",
      timeout: 30_000,
    });
  } catch {
    await page.goto("/welcome", {
      waitUntil: "domcontentloaded",
      timeout: 30_000,
    });
  }
  await expect(
    page.getByRole("heading", { name: "Write. Be met. Watch it bloom." }),
  ).toBeVisible();
}

export async function completeWelcomeSandbox(page: Page): Promise<void> {
  const field = page.getByLabel("Try a quiet line");
  await field.fill("Today I noticed a quieter hour after the rain.");
  const followUp = page.getByRole("button", { name: "See the follow-up" });
  await expect(followUp).toBeEnabled();
  await followUp.click({ noWaitAfter: true });
  await expect(page.getByText("A memory petal opened.")).toBeVisible();
}

export async function signInWithPreviewKey(
  page: Page,
  key = PREVIEW_KEY,
): Promise<void> {
  await openWelcome(page);
  const preview = page.getByLabel("Test garden key");
  await expect(preview).toBeVisible();
  await preview.fill(key);
  await page.getByRole("button", { name: "Open a test garden" }).click();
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
  const leave = page.getByRole("button", { name: "Leave with the tree" });
  await expect(leave).toBeEnabled({ timeout: 20_000 });
  await leave.click();
  const continueButton = page.getByRole("button", { name: "Continue" });
  const retry = page.getByRole("button", { name: "Try again" });
  await expect(continueButton.or(retry)).toBeVisible({ timeout: 45_000 });
  if (await retry.isVisible()) {
    await retry.click();
  }
  await expect(continueButton).toBeVisible({
    timeout: 45_000,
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
  const signOutButton = page.getByRole("button", { name: "Sign out" });
  const loggedOut = page.waitForResponse(
    (response) =>
      response.url().includes("/api/auth/logout") &&
      response.request().method() === "POST",
    { timeout: 20_000 },
  );
  await signOutButton.click({
    noWaitAfter: true,
    force: true,
  });
  const logout = await loggedOut;
  if (!logout.ok()) {
    await signOutButton.click({ noWaitAfter: true, force: true });
  }
  try {
    await expect(welcome).toBeVisible({ timeout: 30_000 });
  } catch {
    // Logout already succeeded; open welcome directly if the in-app navigation stalls.
    await page.goto("/welcome", { waitUntil: "domcontentloaded", timeout: 30_000 });
    await expect(welcome).toBeVisible({ timeout: 15_000 });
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
