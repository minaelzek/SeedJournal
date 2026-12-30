import { defineConfig, devices } from "@playwright/test";

const lab = process.env.SEED_JOURNAL_E2E_LAB === "1";
const baseURL =
  process.env.SEED_JOURNAL_E2E_BASE_URL ??
  (lab ? "http://127.0.0.1:8787" : "https://127.0.0.1:8787");
const usingRemote = Boolean(process.env.SEED_JOURNAL_E2E_BASE_URL);

const webglArgs = [
  "--use-gl=angle",
  "--use-angle=swiftshader",
  "--enable-unsafe-swiftshader",
  "--ignore-gpu-blocklist",
  "--ignore-certificate-errors",
];

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: lab
    ? /(sakura-img2threejs|living-sakura-still-pack|living-conversation)\.mjs$/
    : /.*\.spec\.ts$/,
  timeout: 180_000,
  expect: {
    timeout: 12_000,
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: 0.025,
      threshold: 0.2,
    },
  },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [["github"], ["html", { open: "never" }], ["list"]]
    : [["list"], ["html", { open: "never" }]],
  snapshotPathTemplate:
    "{testDir}/__screenshots__/{projectName}/{testFilePath}/{arg}{ext}",
  use: {
    baseURL,
    ignoreHTTPSErrors: true,
    bypassCSP: true,
    actionTimeout: 20_000,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
    launchOptions: {
      args: webglArgs,
    },
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "mobile",
      use: {
        ...devices["Pixel 7"],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: usingRemote
    ? undefined
    : {
        command: lab
          ? "npm run dev -- --port 8787"
          : "node scripts/start-production-worker.mjs",
        url: `${baseURL}/welcome`,
        ignoreHTTPSErrors: !lab,
        reuseExistingServer: false,
        timeout: 180_000,
      },
});
