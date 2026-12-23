import { env } from "cloudflare:workers";

export const PREVIEW_SUBJECT_ID = "preview-gardener";
export const PREVIEW_EMAIL = "preview@seedjournal.invalid";
export const PREVIEW_DISPLAY_NAME = "Test gardener";
const MIN_PREVIEW_KEY_LENGTH = 24;

function workerEnv(): { SEED_JOURNAL_PREVIEW_KEY?: string } {
  return env as unknown as { SEED_JOURNAL_PREVIEW_KEY?: string };
}

export function previewGardenEnabled(): boolean {
  const configured = workerEnv().SEED_JOURNAL_PREVIEW_KEY?.trim() ?? "";
  return configured.length >= MIN_PREVIEW_KEY_LENGTH;
}

export async function previewKeyMatches(provided: string): Promise<boolean> {
  const expected = workerEnv().SEED_JOURNAL_PREVIEW_KEY?.trim() ?? "";
  if (expected.length < MIN_PREVIEW_KEY_LENGTH) return false;
  const encoder = new TextEncoder();
  const [left, right] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const a = new Uint8Array(left);
  const b = new Uint8Array(right);
  let diff = a.length === b.length ? 0 : 1;
  const length = Math.min(a.length, b.length);
  for (let index = 0; index < length; index += 1) {
    diff |= a[index] ^ b[index];
  }
  return diff === 0;
}
