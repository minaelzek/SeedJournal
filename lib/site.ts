/**
 * Canonical public origin for metadata. Never read request headers here —
 * `headers()` forces dynamic rendering and `cache-control: no-store`.
 * Leave unset in local development so icons and canonicals stay same-origin.
 */
export function publicSiteOrigin(): URL | undefined {
  const configured = process.env.SEED_JOURNAL_PUBLIC_ORIGIN?.trim();
  if (!configured) return undefined;
  try {
    return new URL(configured);
  } catch {
    return undefined;
  }
}
