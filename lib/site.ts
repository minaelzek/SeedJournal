/**
 * Canonical public origin for metadata. Never read request headers here —
 * `headers()` forces dynamic rendering and `cache-control: no-store`.
 * Leave unset in local development so icons and the web manifest stay same-origin.
 */
export const DEFAULT_PUBLIC_ORIGIN =
  "https://seed-journal.mina-playundercut.workers.dev";

export function publicSiteOrigin(): URL | undefined {
  const configured = process.env.SEED_JOURNAL_PUBLIC_ORIGIN?.trim();
  if (!configured) return undefined;
  try {
    return new URL(configured);
  } catch {
    return undefined;
  }
}

export function absolutePublicUrl(path: string): string {
  return new URL(path, publicSiteOrigin() ?? DEFAULT_PUBLIC_ORIGIN).toString();
}
