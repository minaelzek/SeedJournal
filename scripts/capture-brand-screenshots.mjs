/**
 * Capture manifest screenshots and standalone-emulation stills.
 * Requires the app at SEED_JOURNAL_E2E_BASE_URL (default http://127.0.0.1:3000).
 */
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";

const baseURL = process.env.SEED_JOURNAL_E2E_BASE_URL ?? "http://127.0.0.1:3000";
const outDir = resolve("public/screenshots");
const artifactDir = resolve("/opt/cursor/artifacts");

await mkdir(outDir, { recursive: true });
await mkdir(artifactDir, { recursive: true });

const browser = await chromium.launch();

async function capture(name, viewport, path, extraCss) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    isMobile: viewport.width < 500,
    hasTouch: viewport.width < 500,
  });
  const page = await context.newPage();
  await page.goto(`${baseURL}${path}`, { waitUntil: "networkidle" });
  if (extraCss) await page.addStyleTag({ content: extraCss });
  await page.waitForTimeout(800);
  if (name === "narrow-welcome.png" || name === "wide-welcome.png") {
    await page.screenshot({ path: resolve(outDir, name), fullPage: false });
  }
  await page.screenshot({
    path: resolve(artifactDir, name),
    fullPage: false,
  });
  await context.close();
  console.log(`captured ${name}`);
}

const notchCss = `
  :root {
    --sim-sat: 47px;
    --sim-sab: 34px;
  }
  .sj-welcome,
  .sj-privacy,
  .sj-lost,
  .sj-header,
  .sj-site-footer {
    /* Headless Chromium reports 0 env() insets; simulate iPhone notch. */
  }
  .sj-welcome {
    padding-top: max(1.5rem, 47px) !important;
    padding-bottom: max(2rem, 34px) !important;
  }
  .sj-header {
    padding-top: max(0.75rem, 47px) !important;
  }
`;

try {
  await capture("narrow-welcome.png", { width: 390, height: 844 }, "/welcome");
  await capture("wide-welcome.png", { width: 1440, height: 900 }, "/welcome");
  await capture(
    "standalone-mobile-notch.png",
    { width: 390, height: 844 },
    "/welcome",
    notchCss,
  );
  await capture(
    "desktop-1440.png",
    { width: 1440, height: 900 },
    "/welcome",
  );
} finally {
  await browser.close();
}
