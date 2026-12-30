import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export async function childPids(pid) {
  try {
    const { stdout } = await execFileAsync("ps", ["-o", "pid=", "--ppid", String(pid)]);
    return stdout
      .split("\n")
      .map((line) => Number(line.trim()))
      .filter((child) => Number.isInteger(child) && child > 0);
  } catch {
    return [];
  }
}

export async function killProcessTree(pid, signal = "SIGTERM") {
  if (!pid) return;
  const children = await childPids(pid);
  for (const child of children) {
    await killProcessTree(child, signal);
  }
  try {
    process.kill(pid, signal);
  } catch {
    // Process already exited.
  }
}

export async function pidsMatching(marker) {
  const { stdout } = await execFileAsync("ps", ["-eo", "pid=,args="]);
  const pids = [];
  for (const line of stdout.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.includes(marker)) continue;
    const pid = Number(trimmed.split(/\s+/, 1)[0]);
    if (Number.isInteger(pid) && pid > 0 && pid !== process.pid) pids.push(pid);
  }
  return pids;
}
