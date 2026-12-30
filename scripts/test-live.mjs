import { chromium } from "@playwright/test";

const baseURL = (
  process.env.SEED_JOURNAL_LIVE_URL ??
  process.env.SEED_JOURNAL_E2E_BASE_URL ??
  "https://seed-journal.mina-playundercut.workers.dev"
).replace(/\/$/u, "");
const previewKey = process.env.SEED_JOURNAL_PREVIEW_KEY?.trim() ?? "";
const marker = `live-smoke-${Date.now()}-${process.pid}`;

if (!previewKey) {
  console.error(
    "SEED_JOURNAL_PREVIEW_KEY is required for live smoke and is never logged.",
  );
  process.exit(1);
}

const createdIds = [];

async function api(page, path, init = {}) {
  return page.evaluate(
    async ({ path: requestPath, init: requestInit }) => {
      const response = await fetch(requestPath, {
        credentials: "same-origin",
        ...requestInit,
      });
      const text = await response.text();
      let json = null;
      try {
        json = JSON.parse(text);
      } catch {
        json = { raw: text };
      }
      return { status: response.status, json };
    },
    { path, init },
  );
}

async function csrfToken(page) {
  const result = await api(page, "/api/auth/csrf");
  if (result.status !== 200 || !result.json?.csrfToken) {
    throw new Error("Live smoke could not issue a CSRF token.");
  }
  return result.json.csrfToken;
}

async function cleanup(page) {
  if (createdIds.length === 0) return;
  const token = await csrfToken(page);
  for (const entry of createdIds) {
    await api(page, `/api/entries/${entry.id}`, {
      method: "DELETE",
      headers: {
        "content-type": "application/json",
        "x-seedjournal-csrf": token,
      },
      body: JSON.stringify({ expectedRevision: entry.revision }),
    });
  }
}

const browser = await chromium.launch({
  headless: process.env.SEED_JOURNAL_E2E_HEADLESS !== "false",
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
  ],
});

const context = await browser.newContext({
  baseURL,
  viewport: { width: 1280, height: 900 },
  ignoreHTTPSErrors: false,
});
const page = await context.newPage();

try {
  const health = await fetch(`${baseURL}/api/health`);
  if (!health.ok) throw new Error(`Health check failed with ${health.status}.`);
  const healthBody = await health.json();
  if (!healthBody?.ok) throw new Error("Health check did not report ok.");

  await page.goto("/welcome", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Write. Be met. Watch it bloom." }).waitFor();
  await page.getByLabel("Try a quiet line").fill(
    "A live smoke line that never leaves this check.",
  );
  await page.getByRole("button", { name: "See the follow-up" }).click();
  await page.getByText("A memory petal opened.").waitFor();

  await page.getByLabel("Test journal key").fill(previewKey);
  await page.getByRole("button", { name: "Open a test journal" }).click();
  await page.locator("main.sj-home").waitFor({ timeout: 60_000 });

  await page
    .getByRole("button", {
      name: /Begin a reflection|Care for the sakura|Care for the tree|Continue reflection|Write another page/,
    })
    .first()
    .click();
  await page.getByLabel("Journal entry").fill(
    `Live smoke ${marker}: a short private line used only to prove save and cleanup.`,
  );
  await page.locator('[role="status"]').filter({ hasText: /^Saved$/ }).waitFor({
    timeout: 20_000,
  });

  const bootstrap = await api(page, "/api/bootstrap");
  if (bootstrap.status !== 200) {
    throw new Error("Bootstrap failed after live sign-in.");
  }
  const listed = await api(page, "/api/entries");
  if (listed.status !== 200) throw new Error("Could not list live entries.");

  // Decrypt in the page so the account data key never leaves the browser session.
  const found = await page.evaluate(
    async ({ dataKey, accountId, marker: runMarker }) => {
      function base64ToBytes(value) {
        const binary = atob(value);
        return Uint8Array.from(binary, (character) => character.charCodeAt(0));
      }
      const raw = base64ToBytes(dataKey);
      const key = await crypto.subtle.importKey(
        "raw",
        raw,
        { name: "AES-GCM", length: 256 },
        false,
        ["decrypt"],
      );
      const listedEntries = await fetch("/api/entries", { credentials: "same-origin" }).then(
        (response) => response.json(),
      );
      const matches = [];
      for (const envelope of listedEntries.entries ?? []) {
        const aad = new TextEncoder().encode(
          `SeedJournal|entry|1|${accountId}|${envelope.id}|${envelope.revision}`,
        );
        try {
          const plaintext = await crypto.subtle.decrypt(
            {
              name: "AES-GCM",
              iv: base64ToBytes(envelope.iv),
              additionalData: aad,
              tagLength: 128,
            },
            key,
            base64ToBytes(envelope.ciphertext),
          );
          const payload = JSON.parse(new TextDecoder().decode(plaintext));
          if (typeof payload.body === "string" && payload.body.includes(runMarker)) {
            matches.push({ id: envelope.id, revision: envelope.revision });
          }
        } catch {
          // Skip envelopes this session cannot open.
        }
      }
      return matches;
    },
    {
      dataKey: bootstrap.json.dataKey,
      accountId: bootstrap.json.account.id,
      marker,
    },
  );
  createdIds.push(...found);
  if (createdIds.length === 0) {
    throw new Error("Live smoke saved a draft but could not find it for cleanup.");
  }

  await page.getByRole("button", { name: "Leave journal unfinished" }).click();
  await page.locator("main.sj-home").waitFor();
  await cleanup(page);
  createdIds.length = 0;

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("heading", { name: "Write. Be met. Watch it bloom." }).waitFor();
  console.log(`Live smoke passed against ${baseURL}.`);
} catch (error) {
  try {
    await cleanup(page);
  } catch {
    // Cleanup is best-effort after a failed smoke.
  }
  console.error(error instanceof Error ? error.message : "Live smoke failed.");
  process.exitCode = 1;
} finally {
  await context.close();
  await browser.close();
}
