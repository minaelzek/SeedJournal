import { spawn } from "node:child_process";
import { access, mkdir, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { killProcessTree } from "./process-tree.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const PORT = process.env.SEED_JOURNAL_WORKER_PORT ?? "8787";
const HOST = process.env.SEED_JOURNAL_WORKER_HOST ?? "127.0.0.1";
const PERSIST =
  process.env.SEED_JOURNAL_WORKER_PERSIST ??
  resolve(ROOT, ".wrangler/e2e-state");
const PROTOCOL = process.env.SEED_JOURNAL_WORKER_PROTOCOL ?? "https";
const PREVIEW_KEY =
  process.env.SEED_JOURNAL_PREVIEW_KEY ??
  "seed-journal-e2e-preview-key-32chars";
// Test-only wrap key. Distinct from the built-in development wrap material.
const WRAP_KEY =
  process.env.ACCOUNT_WRAP_KEY ??
  "c2VlZGpvdXJuYWwtZTJlLXRlc3Qtd3JhcC1rZXktMzI=";

function run(command, args, options = {}) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, {
      cwd: ROOT,
      stdio: options.stdio ?? "inherit",
      env: { ...process.env, ...options.env },
    });
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (code === 0) {
        resolvePromise();
        return;
      }
      reject(
        new Error(
          `${command} ${args.join(" ")} exited with ${
            signal ? `signal ${signal}` : `code ${code}`
          }.`,
        ),
      );
    });
  });
}

async function ensureBuild() {
  try {
    await access(resolve(ROOT, "dist/server/wrangler.json"));
  } catch {
    throw new Error(
      "Production worker requires a build. Run `npm run build` first.",
    );
  }
}

async function migrate() {
  if (process.env.SEED_JOURNAL_WORKER_RESET !== "0") {
    await rm(PERSIST, { recursive: true, force: true });
  }
  await mkdir(PERSIST, { recursive: true });
  await run("npx", [
    "wrangler",
    "d1",
    "migrations",
    "apply",
    "seedjournal",
    "--local",
    "--persist-to",
    PERSIST,
    "--config",
    resolve(ROOT, "wrangler.toml"),
  ]);
}

await ensureBuild();
await migrate();

const wrangler = spawn(
  "npx",
  [
    "wrangler",
    "dev",
    "--config",
    resolve(ROOT, "dist/server/wrangler.json"),
    "--local",
    "--persist-to",
    PERSIST,
    "--port",
    String(PORT),
    "--ip",
    HOST,
    "--local-protocol",
    PROTOCOL,
    "--show-interactive-dev-session=false",
    "--var",
    `ACCOUNT_WRAP_KEY:${WRAP_KEY}`,
    "--var",
    `SEED_JOURNAL_PREVIEW_KEY:${PREVIEW_KEY}`,
  ],
  {
    cwd: ROOT,
    stdio: "inherit",
    env: {
      ...process.env,
      WRANGLER_WRITE_LOGS: "false",
    },
  },
);

let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  await killProcessTree(wrangler.pid, signal);
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});
process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
process.on("exit", () => {
  if (wrangler.pid) {
    try {
      process.kill(wrangler.pid, "SIGTERM");
    } catch {
      // Child already exited.
    }
  }
});
wrangler.once("exit", (code) => {
  process.exit(code ?? 1);
});
