import { spawn } from "node:child_process";
import { mkdir, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const ROOT = resolve(import.meta.dirname, "../..");

export const INTEGRATION_PORT = process.env.SEED_JOURNAL_INTEGRATION_PORT ?? "8791";
export const INTEGRATION_ORIGIN = `https://127.0.0.1:${INTEGRATION_PORT}`;
export const INTEGRATION_PREVIEW_KEY =
  process.env.SEED_JOURNAL_PREVIEW_KEY ??
  "seed-journal-e2e-preview-key-32chars";

export async function startIntegrationWorker() {
  const persist = resolve(ROOT, ".wrangler/integration-state");
  await rm(persist, { recursive: true, force: true });
  await mkdir(persist, { recursive: true });

  const child = spawn("node", ["scripts/start-production-worker.mjs"], {
    cwd: ROOT,
    env: {
      ...process.env,
      SEED_JOURNAL_WORKER_PORT: INTEGRATION_PORT,
      SEED_JOURNAL_WORKER_PERSIST: persist,
      SEED_JOURNAL_PREVIEW_KEY: INTEGRATION_PREVIEW_KEY,
    },
    stdio: ["ignore", "ignore", "ignore"],
  });

  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error("Integration worker exited before becoming healthy.");
    }
    try {
      const response = await fetch(`${INTEGRATION_ORIGIN}/api/health`, {
        // Node fetch honors NODE_TLS_REJECT_UNAUTHORIZED.
      });
      if (response.ok) {
        return {
          origin: INTEGRATION_ORIGIN,
          previewKey: INTEGRATION_PREVIEW_KEY,
          async stop() {
            child.kill("SIGTERM");
            await delay(800);
            if (child.exitCode === null) child.kill("SIGKILL");
          },
        };
      }
    } catch {
      // Worker is still starting, including its self-signed TLS handshake.
    }
    await delay(400);
  }

  child.kill("SIGTERM");
  throw new Error("Integration worker did not become healthy.");
}

export function cookieHeader(response) {
  const cookies = response.headers.getSetCookie?.() ?? [];
  return cookies.map((cookie) => cookie.split(";", 1)[0]).join("; ");
}

export function mergeCookies(existing, response) {
  const jar = new Map();
  for (const part of existing.split(";").map((item) => item.trim()).filter(Boolean)) {
    const [name, ...rest] = part.split("=");
    jar.set(name, rest.join("="));
  }
  for (const cookie of response.headers.getSetCookie?.() ?? []) {
    const [pair] = cookie.split(";");
    const [name, ...rest] = pair.split("=");
    if (!rest.join("=")) jar.delete(name);
    else jar.set(name, rest.join("="));
  }
  return [...jar.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
}
