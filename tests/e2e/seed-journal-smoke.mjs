import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { chromium, test } from "@playwright/test";

const require = createRequire(import.meta.url);
const axePath = require.resolve("axe-core/axe.min.js");
const baseURL =
  process.env.SEED_JOURNAL_E2E_BASE_URL ?? "http://127.0.0.1:8787";
const runId =
  process.env.SEED_JOURNAL_E2E_RUN_ID ?? `${Date.now()}-${process.pid}`;
const authHeaders = {
  "oai-authenticated-user-id":
    process.env.SEED_JOURNAL_E2E_USER_ID ?? `seed-journal-e2e-${runId}`,
  "oai-authenticated-user-email":
    process.env.SEED_JOURNAL_E2E_USER_EMAIL ?? "seed-journal-e2e@example.test",
};

test.describe.configure({ timeout: 300_000 });

async function waitForPrivateSession(page) {
  await page.goto("/welcome", { waitUntil: "domcontentloaded" });
  const localEnter = page.getByRole("button", { name: "Continue in this garden" });
  try {
    await localEnter.waitFor({ state: "visible", timeout: 8_000 });
    await localEnter.click();
  } catch {
    await page.goto("/", { waitUntil: "domcontentloaded" });
  }

  await page.locator("main.sj-home").waitFor({ state: "visible", timeout: 60_000 });
  assert.equal(await page.getByLabel("Journal passphrase").count(), 0);
}

async function assertNoBlockingA11y(page, screenName) {
  await page.evaluate(async () => {
    const animations = document.getAnimations().filter((animation) => {
      const timing = animation.effect?.getTiming();
      return timing?.iterations !== Infinity;
    });
    await Promise.all(
      animations.map((animation) => animation.finished.catch(() => undefined)),
    );
  });
  if (!(await page.evaluate(() => Boolean(window.axe)))) {
    await page.addScriptTag({ path: axePath });
  }
  const result = await page.evaluate(async () =>
    window.axe.run(document, {
      resultTypes: ["violations"],
    }),
  );
  const blocking = result.violations.filter((violation) =>
    ["critical", "serious", "moderate"].includes(violation.impact),
  );
  assert.deepEqual(
    blocking,
    [],
    `${screenName} has accessibility violations: ${blocking
      .map(
        (violation) =>
          `${violation.id} (${violation.impact}): ${violation.nodes
            .map((node) => node.target.join(" "))
            .join("; ")}`,
      )
      .join(" | ")}`,
  );
}

async function completeReflection(page) {
  const begin = page.getByRole("button", {
    name: /Begin a reflection|Care for the sakura|Care for the tree|Continue reflection|Write another page/,
  }).first();
  await begin.focus();
  await page.keyboard.press("Enter");
  const body = page.getByLabel("Journal entry");
  await body.waitFor({ state: "visible", timeout: 15_000 });
  await assertNoBlockingA11y(page, "journal writing view");
  await body.fill(
    "Today I noticed a small change in how I met the next step. It felt gentler, clearer, and worth remembering.",
  );
  await page
    .locator('[role="status"]')
    .filter({ hasText: /^Saved$/ })
    .waitFor({ state: "visible", timeout: 15_000 });
  await page.getByRole("button", { name: "Send" }).click({ noWaitAfter: true });
  await page.locator("#sj-converse-ask").waitFor({ state: "visible", timeout: 15_000 });
  await page.getByRole("button", { name: "Leave with the tree" }).click({ noWaitAfter: true });
  await page.getByRole("button", { name: "Return to your sakura" }).click({ noWaitAfter: true });
  await page.locator("main.sj-home").waitFor({ state: "visible" });
}

test("Seed Journal core browser and accessibility smoke flow", async () => {
  const browser = await chromium.launch({
    headless: process.env.SEED_JOURNAL_E2E_HEADLESS !== "false",
  });
  const context = await browser.newContext({
    baseURL,
    extraHTTPHeaders: authHeaders,
    viewport: { width: 1280, height: 900 },
    reducedMotion: "reduce",
    bypassCSP: true,
  });
  const page = await context.newPage();

  try {
    await page.goto("/welcome", { waitUntil: "networkidle" });
    await page.getByRole("heading", { name: "Write. Be met. Watch it bloom." }).waitFor();
    const tryField = page.getByLabel("Try a quiet line");
    await tryField.click();
    await tryField.fill("");
    await tryField.pressSequentially(
      "Today I noticed a quieter hour after the rain.",
    );
    await assertNoBlockingA11y(page, "welcome");
    const followUp = page.getByRole("button", { name: "See the follow-up" });
    await followUp.waitFor({ state: "visible" });
    await page.waitForFunction(() => {
      const button = [...document.querySelectorAll("button")].find((node) =>
        node.textContent?.includes("See the follow-up"),
      );
      return Boolean(button && !button.disabled);
    });
    await followUp.click();
    await page.getByText("A memory petal opened.").waitFor();
    await assertNoBlockingA11y(page, "welcome sandbox");
    await page.getByLabel("Try a quiet line").fill("");

    await page.goto("/privacy", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "How a journal is kept." }).waitFor();
    await assertNoBlockingA11y(page, "privacy");

    await page.goto("/terms", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Terms of the garden." }).waitFor();
    await assertNoBlockingA11y(page, "terms");

    await page.goto("/this-path-does-not-grow", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "This path does not grow here." }).waitFor();
    await page.waitForFunction(
      () => document.title === "Page not found · Seed Journal",
    );
    assert.equal(await page.title(), "Page not found · Seed Journal");
    await assertNoBlockingA11y(page, "404");

    await waitForPrivateSession(page);
    await assertNoBlockingA11y(page, "private landing");

    await completeReflection(page);
    await assertNoBlockingA11y(page, "growth landing");

    await page.getByRole("button", { name: "Explore memory petals" }).click();
    const memory = page.getByRole("button", { name: "Open tree memory 1" });
    await memory.focus();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Close memory" }).click();
    await page.getByRole("button", { name: "Explore memory petals" }).click();
    await memory.focus();
    await page.keyboard.press("Space");
    await page.getByRole("dialog").waitFor({ state: "visible" });
    await page.getByRole("button", { name: "Close memory" }).click();

    await page.getByRole("button", { name: "Open journal archive" }).click();
    await page.getByRole("heading", { name: "Journal" }).waitFor();
    await assertNoBlockingA11y(page, "archive");
    await page.getByRole("button", { name: "Calendar" }).click();
    await page.getByRole("button", { name: "Previous month" }).waitFor();
    await assertNoBlockingA11y(page, "archive calendar");
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitForPrivateSession(page);
    await page.getByRole("button", { name: "Open journal archive" }).click();
    await page.locator(".sj-archive__row").first().waitFor({ state: "visible" });
    await page.locator(".sj-archive__row").first().click();
    await page.locator(".sj-entry-reader").waitFor({ state: "visible" });
    await assertNoBlockingA11y(page, "entry reader");
    await page.getByRole("button", { name: "Revisit this memory" }).click();
    await page.getByRole("button", { name: "Leave journal unfinished" }).click();
    await page.locator("main.sj-home").waitFor({ state: "visible" });

    await page.getByRole("button", { name: "Open settings" }).click();
    await page.getByRole("heading", { name: "Journal settings" }).waitFor();
    await assertNoBlockingA11y(page, "settings");

    await page.getByRole("button", { name: /Encrypted backup Locked/ }).click();
    await page.getByLabel("Passphrase", { exact: true }).fill("correct-horse-battery");
    await page.getByLabel("Repeat passphrase").fill("correct-horse-battery");
    const encryptedDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download the encrypted copy" }).click();
    assert.match((await encryptedDownload).suggestedFilename(), /\.seedjournal$/);

    await page.getByRole("button", { name: /Readable pages/ }).click();
    const readableDownload = page.waitForEvent("download");
    await page
      .getByRole("group", { name: "Download readable pages" })
      .getByRole("button", { name: "Download the readable copy" })
      .click();
    assert.match((await readableDownload).suggestedFilename(), /\.md$/);

    await page.getByRole("button", { name: "Return to garden" }).click();
    await page.getByRole("button", { name: "Open journal archive" }).click();
    await page
      .locator(".sj-archive__row")
      .filter({ has: page.locator(".sj-archive__row-form") })
      .first()
      .click();
    await page.getByRole("button", { name: "Delete entry" }).click();
    await page.getByRole("button", { name: "Delete entry" }).last().click();
    await page.locator("main.sj-home").waitFor({ state: "visible" });

    await page.getByRole("button", { name: "Sign out" }).click();
    await page.getByRole("heading", { name: "Write. Be met. Watch it bloom." }).waitFor();
    await waitForPrivateSession(page);
    await page.getByRole("button", { name: /Begin a reflection|Care for the sakura|Care for the tree|Continue reflection|Write another page/ }).first().click();
    await page.getByLabel("Journal entry").fill(
      "This draft is intentionally saved while offline so it can recover when the connection returns.",
    );
    await context.setOffline(true);
    await page.waitForTimeout(2_200);
    await page
      .locator(".sj-sync-status")
      .filter({ hasText: "Offline. Changes will sync when you reconnect." })
      .waitFor({ state: "visible", timeout: 15_000 });
    const syncedDraft = page.waitForResponse(
      (response) => {
        const path = new URL(response.url()).pathname;
        const method = response.request().method();
        const created = path === "/api/entries" && method === "POST";
        const updated = /^\/api\/entries\/[^/]+$/.test(path) && method === "PUT";
        return (created || updated) && response.ok();
      },
      { timeout: 15_000 },
    );
    await context.setOffline(false);
    await syncedDraft;

    const mobileContext = await browser.newContext({
      baseURL,
      extraHTTPHeaders: authHeaders,
      viewport: { width: 375, height: 812 },
      reducedMotion: "reduce",
      bypassCSP: true,
    });
    const mobilePage = await mobileContext.newPage();
    try {
      await waitForPrivateSession(mobilePage);
      await assertNoBlockingA11y(mobilePage, "narrow mobile landing");
      const layout = await mobilePage.evaluate(() => ({
        viewport: window.innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        reducedGarden: Boolean(
          document.querySelector(
            '[data-living-sakura-scene][data-reduced-motion="true"]',
          ) ||
            document.querySelector('.sj-garden-scene[data-reduced-motion="true"]'),
        ),
      }));
      assert.ok(layout.documentWidth <= layout.viewport + 1, "mobile layout overflows horizontally");
      assert.equal(layout.reducedGarden, true, "reduced-motion garden state is missing");
      const performanceBaseline = await mobilePage.evaluate((currentLayout) => {
        const navigation = performance.getEntriesByType("navigation")[0];
        const paints = performance.getEntriesByType("paint");
        return {
          domContentLoaded:
            navigation && "domContentLoadedEventEnd" in navigation
              ? navigation.domContentLoadedEventEnd
              : null,
          responseEnd:
            navigation && "responseEnd" in navigation ? navigation.responseEnd : null,
          firstContentfulPaint:
            paints.find((entry) => entry.name === "first-contentful-paint")?.startTime ??
            null,
          viewport: currentLayout.viewport,
          documentWidth: currentLayout.documentWidth,
        };
      }, layout);
      await test.info().attach("mobile-performance.json", {
        body: JSON.stringify(performanceBaseline, null, 2),
        contentType: "application/json",
      });
    } finally {
      await mobileContext.close();
    }
  } finally {
    await context.close();
    await browser.close();
  }
});
