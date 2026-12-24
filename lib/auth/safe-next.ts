/**
 * Post-sign-in return paths. Only same-origin relative URLs are allowed,
 * and only for known Seed Journal surfaces.
 */

const ALLOWED_EXACT = new Set([
  "/",
  "/journal",
  "/journal/new",
  "/settings",
  "/privacy",
  "/terms",
]);

const ENTRY_PATH = /^\/journal\/[0-9a-f-]+$/iu;

function decodeOnce(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

function pathOnly(value: string): string {
  const cut = value.search(/[?#]/u);
  return cut === -1 ? value : value.slice(0, cut);
}

function isSafeRelativePath(value: string): boolean {
  if (!value.startsWith("/")) return false;
  if (value.startsWith("//")) return false;
  if (value.includes("\\")) return false;
  if (value.includes("://")) return false;
  if (value.includes("@")) return false;
  return true;
}

/** Returns a safe in-app path, or null when the value must be ignored. */
export function safeNextPath(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value || !isSafeRelativePath(value)) return null;

  const decoded = decodeOnce(value);
  if (!decoded || !isSafeRelativePath(decoded)) return null;

  const path = pathOnly(decoded);
  if (!ALLOWED_EXACT.has(path) && !ENTRY_PATH.test(path)) return null;
  return value;
}

export function welcomePathFor(returnPath: string | null | undefined): string {
  const next = safeNextPath(returnPath);
  if (!next || next === "/") return "/welcome";
  return `/welcome?next=${encodeURIComponent(next)}`;
}

export function destinationAfterSignIn(
  nextRaw: string | null | undefined,
): string {
  const next = safeNextPath(nextRaw);
  if (next && next !== "/") return next;
  return "/?arrive=1";
}
