import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

const baseURL = process.env.SEED_JOURNAL_E2E_BASE_URL ?? "https://127.0.0.1:8787";
const previewKey =
  process.env.SEED_JOURNAL_PREVIEW_KEY ?? "seed-journal-e2e-preview-key-32chars";
const outDir = "/opt/cursor/artifacts/screens";
mkdirSync(outDir, { recursive: true });

const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];
const themes = ["light", "dark"];
const journalBody =
  "Today I noticed a small change in how I met the next step. It felt gentler, clearer, and worth remembering.";

async function fillUntilEnabled(page, fieldName, value, buttonName) {
  const field = page.getByLabel(fieldName);
  const button = page.getByRole("button", { name: buttonName });
  await field.waitFor({ state: "visible", timeout: 20_000 });
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    await field.fill(value);
    if (await button.isEnabled()) return;
    await page.waitForTimeout(250);
  }
  throw new Error(`${buttonName} stayed disabled after filling ${fieldName}`);
}

async function signIn(page) {
  await page.goto("/welcome", { waitUntil: "domcontentloaded" });
  const preview = page.getByLabel("Test journal key");
  if (await preview.count()) {
    await fillUntilEnabled(
      page,
      "Test journal key",
      previewKey,
      "Open a test journal",
    );
    await clickButton(page, "Open a test journal");
  } else {
    const localEnter = page.getByRole("button", { name: "Continue in this garden" });
    await localEnter.waitFor({ state: "visible", timeout: 15_000 });
    await localEnter.click({ force: true, noWaitAfter: true });
  }
  await page.locator("main.sj-home").waitFor({ state: "visible", timeout: 90_000 });
}

async function shot(page, name) {
  await page.waitForTimeout(700);
  await page.screenshot({
    path: `${outDir}/${name}.png`,
    fullPage: false,
    timeout: 90_000,
    animations: "disabled",
  });
  console.log(`captured ${name}`);
}

async function clickButton(page, name) {
  const button = page.getByRole("button", { name }).first();
  await button.waitFor({ state: "visible", timeout: 20_000 });
  await button.click({ force: true, noWaitAfter: true, timeout: 15_000 });
}

async function fillJournal(page) {
  const body = page.getByLabel("Journal entry");
  const send = page.getByRole("button", { name: "Send" });
  await body.waitFor({ state: "visible", timeout: 15_000 });
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    await body.fill(journalBody);
    if (await send.isEnabled()) break;
    await page.waitForTimeout(250);
  }
  if (!(await send.isEnabled())) {
    throw new Error("Send stayed disabled after writing the journal entry");
  }
  await page.locator('[role="status"]').filter({ hasText: /^Saved$/ }).waitFor({
    state: "visible",
    timeout: 30_000,
  });
}

const browser = await chromium.launch({
  headless: true,
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
  ],
});

try {
  for (const viewport of viewports) {
    for (const theme of themes) {
      const context = await browser.newContext({
        baseURL,
        ignoreHTTPSErrors: true,
        viewport: { width: viewport.width, height: viewport.height },
        colorScheme: theme,
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();
      const prefix = `${viewport.name}-${theme}`;

      await page.goto("/welcome", { waitUntil: "networkidle" });
      await page.getByRole("heading", { name: "Write. Be met. Watch it bloom." }).waitFor();
      await page.waitForTimeout(1800);
      await shot(page, `${prefix}-welcome-initial`);

      await fillUntilEnabled(
        page,
        "Try a quiet line",
        "Today I noticed a quieter hour after the rain.",
        "See the follow-up",
      );
      await clickButton(page, "See the follow-up");
      await page.getByText("A memory petal opened.").waitFor();
      await shot(page, `${prefix}-welcome-bloom`);

      await page.goto("/privacy", { waitUntil: "domcontentloaded" });
      await page.getByRole("heading", { name: "How a journal is kept." }).waitFor();
      await shot(page, `${prefix}-privacy`);

      await page.goto("/terms", { waitUntil: "domcontentloaded" });
      await page.getByRole("heading", { name: "Terms of the garden." }).waitFor();
      await shot(page, `${prefix}-terms`);

      await page.goto("/this-path-does-not-grow", { waitUntil: "domcontentloaded" });
      await page.getByRole("heading", { name: "This path does not grow here." }).waitFor();
      await shot(page, `${prefix}-404`);

      await signIn(page);
      await page.waitForTimeout(1800);
      if (await page.getByRole("button", { name: "Begin a reflection" }).count()) {
        await clickButton(page, "Begin a reflection");
        await fillJournal(page);
        await clickButton(page, "Send");
        await page.locator("#sj-converse-ask").waitFor({ state: "visible", timeout: 20_000 });
        await clickButton(page, "Leave with the tree");
        const firstContinue = page.getByRole("button", { name: "Continue" });
        await firstContinue.waitFor({ state: "visible", timeout: 45_000 });
        await firstContinue.click({ force: true, noWaitAfter: true });
        await page.locator("main.sj-home").waitFor({ state: "visible", timeout: 30_000 });
        await page.waitForTimeout(1800);
      }
      await shot(page, `${prefix}-home`);

      const begin = page.getByRole("button", {
        name: /Begin a reflection|Care for the sakura|Care for the tree|Continue reflection|Write another page/,
      }).first();
      await begin.click({ force: true, noWaitAfter: true });
      await page.getByLabel("Journal entry").waitFor({ state: "visible", timeout: 15_000 });
      await page.waitForTimeout(2400);
      await page.getByText("Saving…").waitFor({ state: "hidden", timeout: 8_000 }).catch(() => {});
      await shot(page, `${prefix}-composer`);
      await fillJournal(page);
      await clickButton(page, "Send");
      await page.locator("#sj-converse-ask").waitFor({ state: "visible", timeout: 20_000 });
      await clickButton(page, "Leave with the tree");
      const cont = page.getByRole("button", { name: "Continue" });
      await cont.waitFor({ state: "visible", timeout: 45_000 });
      await page.locator(".sj-growth-reveal[data-copy-ready]").waitFor({
        state: "visible",
        timeout: 20_000,
      });
      await page.locator(".sj-growth-reveal__caption[data-ready]").waitFor({
        state: "visible",
        timeout: 20_000,
      });
      await page.waitForTimeout(500);
      await shot(page, `${prefix}-growth-reveal`);
      await cont.click({ force: true, noWaitAfter: true });
      await page.locator("main.sj-home").waitFor({ state: "visible", timeout: 30_000 });

      await clickButton(page, "Open journal archive");
      await page.getByRole("heading", { name: "Journal" }).waitFor();
      await shot(page, `${prefix}-archive`);
      await page.locator(".sj-archive__row").first().click();
      await page.locator(".sj-entry-reader").waitFor({ state: "visible" });
      await shot(page, `${prefix}-reader`);
      const readerBack = page.getByRole("button", { name: "Return home" });
      if (await readerBack.count()) {
        await readerBack.click({ force: true, noWaitAfter: true });
      }
      const archiveBack = page.getByRole("button", { name: "Return to garden" });
      if (await archiveBack.count()) {
        await archiveBack.click({ force: true, noWaitAfter: true });
      }
      if (!(await page.locator("main.sj-home").count())) {
        await page.goto("/", { waitUntil: "domcontentloaded" });
      }
      if (!(await page.locator("main.sj-home").count())) {
        await signIn(page);
      }
      await page.locator("main.sj-home").waitFor({ state: "visible", timeout: 30_000 });
      await clickButton(page, "Open settings");
      await page.getByRole("heading", { name: "Journal settings" }).waitFor({
        state: "visible",
        timeout: 20_000,
      });
      await shot(page, `${prefix}-settings`);

      await context.close();
    }
  }
} finally {
  await browser.close();
}

console.log(`Wrote screenshots to ${outDir}`);
