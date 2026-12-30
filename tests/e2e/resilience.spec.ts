import {
  beginReflection,
  composeAndSave,
  signInWithPreviewKey,
  signOut,
} from "./support/app";
import { test, expect } from "./support/fixtures";

test.describe("resilience", () => {
  test("offline draft recovers when the connection returns", async ({
    page,
    context,
  }) => {
    await signInWithPreviewKey(page);
    await beginReflection(page);
    await page.getByLabel("Journal entry").fill(
      "This draft is intentionally saved while offline so it can recover when the connection returns.",
    );
    await context.setOffline(true);
    await page.waitForTimeout(2_200);
    await expect(
      page.locator(".sj-sync-status").filter({
        hasText: "Offline. Changes will sync when you reconnect.",
      }),
    ).toBeVisible({ timeout: 15_000 });
    const synced = page.waitForResponse((response) => {
      const path = new URL(response.url()).pathname;
      const method = response.request().method();
      const created = path === "/api/entries" && method === "POST";
      const updated = /^\/api\/entries\/[^/]+$/.test(path) && method === "PUT";
      return (created || updated) && response.ok();
    });
    await context.setOffline(false);
    await synced;
    await page.getByRole("button", { name: "Leave journal unfinished" }).click();
    await expect(page.locator("main.sj-home")).toBeVisible();
    await signOut(page);
  });

  test("inactivity warning appears and the garden locks after a quiet stretch", async ({
    page,
  }) => {
    await page.clock.install();
    await signInWithPreviewKey(page);
    await page.clock.fastForward("14:00");
    await expect(
      page.getByText("You’ll be signed out in a minute if the garden stays quiet."),
    ).toBeVisible();
    await page.clock.fastForward("01:00");
    await page.clock.resume();
    await page.waitForURL(/\/welcome/, { timeout: 60_000 });
    await expect(
      page.getByRole("heading", { name: "Write. Be met. Watch it bloom." }),
    ).toBeVisible({ timeout: 30_000 });
  });

  test("preview sign-in is rate limited after repeated attempts", async ({
    request,
  }) => {
    const csrfResponse = await request.get("/api/auth/csrf");
    expect(csrfResponse.ok()).toBeTruthy();
    const csrf = (await csrfResponse.json()) as { csrfToken: string };
    const ip = `203.0.113.${Math.floor(Math.random() * 200) + 20}`;
    let lastStatus = 0;
    for (let attempt = 0; attempt < 9; attempt += 1) {
      const response = await request.post("/api/auth/preview-session", {
        headers: {
          "content-type": "application/json",
          origin: new URL(csrfResponse.url()).origin,
          "sec-fetch-site": "same-origin",
          "x-seedjournal-csrf": csrf.csrfToken,
          "cf-connecting-ip": ip,
        },
        data: { previewKey: "wrong-preview-key-for-rate-limit" },
      });
      lastStatus = response.status();
    }
    expect(lastStatus).toBe(429);
  });

  test("compose autosave status is visible while writing", async ({ page }) => {
    await signInWithPreviewKey(page);
    await composeAndSave(page);
    await page.getByRole("button", { name: "Leave journal unfinished" }).click();
    await expect(page.locator("main.sj-home")).toBeVisible();
    await signOut(page);
  });
});
