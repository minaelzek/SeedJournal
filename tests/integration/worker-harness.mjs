import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdir, readFile, rm } from "node:fs/promises";
import { createConnection } from "node:net";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import {
  killProcessTree,
  pidsMatching,
} from "../../scripts/process-tree.mjs";

const ROOT = resolve(import.meta.dirname, "../..");

export const INTEGRATION_PORT = process.env.SEED_JOURNAL_INTEGRATION_PORT ?? "8791";
export const INTEGRATION_ORIGIN = `https://127.0.0.1:${INTEGRATION_PORT}`;
export const INTEGRATION_PREVIEW_KEY =
  process.env.SEED_JOURNAL_PREVIEW_KEY ??
  "seed-journal-e2e-preview-key-32chars";

const PERSIST = resolve(ROOT, ".wrangler/integration-state");
const LOG_PATH = resolve(ROOT, ".wrangler/integration-worker.log");
const REQUEST_TIMEOUT_MS = 20_000;

function portOpen(port) {
  return new Promise((resolvePromise) => {
    const socket = createConnection({ host: "127.0.0.1", port: Number(port) });
    socket.once("connect", () => {
      socket.end();
      resolvePromise(true);
    });
    socket.once("error", () => {
      resolvePromise(false);
    });
  });
}

async function waitForPort(port, open, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if ((await portOpen(port)) === open) return true;
    await delay(150);
  }
  return (await portOpen(port)) === open;
}

async function stopLeftoverWorkers() {
  const markers = [PERSIST, `--port ${INTEGRATION_PORT}`, `--port=${INTEGRATION_PORT}`];
  const pids = new Set();
  for (const marker of markers) {
    for (const pid of await pidsMatching(marker)) pids.add(pid);
  }
  for (const pid of pids) {
    await killProcessTree(pid, "SIGTERM");
  }
  if (pids.size > 0) {
    await waitForPort(INTEGRATION_PORT, false, 5_000);
  }
  for (const pid of pids) {
    await killProcessTree(pid, "SIGKILL");
  }
  await waitForPort(INTEGRATION_PORT, false, 5_000);
}

export async function readWorkerLogTail(maxChars = 4_000) {
  try {
    const text = await readFile(LOG_PATH, "utf8");
    return text.slice(-maxChars);
  } catch {
    return "";
  }
}

export async function startIntegrationWorker() {
  await stopLeftoverWorkers();
  await rm(PERSIST, { recursive: true, force: true });
  await mkdir(resolve(ROOT, ".wrangler"), { recursive: true });
  await mkdir(PERSIST, { recursive: true });

  const log = createWriteStream(LOG_PATH, { flags: "w" });
  const child = spawn("node", ["scripts/start-production-worker.mjs"], {
    cwd: ROOT,
    env: {
      ...process.env,
      SEED_JOURNAL_WORKER_PORT: INTEGRATION_PORT,
      SEED_JOURNAL_WORKER_PERSIST: PERSIST,
      SEED_JOURNAL_PREVIEW_KEY: INTEGRATION_PREVIEW_KEY,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.pipe(log);
  child.stderr.pipe(log);

  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      const tail = await readWorkerLogTail();
      throw new Error(
        `Integration worker exited before becoming healthy.\n${tail}`,
      );
    }
    try {
      const response = await fetch(`${INTEGRATION_ORIGIN}/api/health`, {
        signal: AbortSignal.timeout(2_000),
      });
      if (response.ok) {
        return {
          origin: INTEGRATION_ORIGIN,
          previewKey: INTEGRATION_PREVIEW_KEY,
          async stop() {
            await killProcessTree(child.pid, "SIGTERM");
            const closed = await waitForPort(INTEGRATION_PORT, false, 8_000);
            if (!closed || child.exitCode === null) {
              await killProcessTree(child.pid, "SIGKILL");
              await stopLeftoverWorkers();
            }
            log.end();
          },
        };
      }
    } catch {
      // Worker is still starting, including its self-signed TLS handshake.
    }
    await delay(400);
  }

  await killProcessTree(child.pid, "SIGTERM");
  await stopLeftoverWorkers();
  log.end();
  const tail = await readWorkerLogTail();
  throw new Error(`Integration worker did not become healthy.\n${tail}`);
}

export async function apiFetch(url, init = {}) {
  const request = () =>
    fetch(url, {
      ...init,
      signal: init.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  try {
    return await request();
  } catch {
    // A local wrangler stall can drop one request and then recover.
    await delay(400);
    try {
      return await request();
    } catch (retryError) {
      const tail = await readWorkerLogTail();
      const wrapped = new Error(
        `${retryError instanceof Error ? retryError.message : String(retryError)}\n${tail}`,
      );
      wrapped.cause = retryError;
      throw wrapped;
    }
  }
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
