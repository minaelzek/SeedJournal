const INDEXABLE_PATHS = new Set([
  "/welcome",
  "/welcome/",
  "/privacy",
  "/privacy/",
  "/terms",
  "/terms/",
  "/robots.txt",
  "/manifest.webmanifest",
]);

export function isIndexablePublicPath(pathname: string): boolean {
  return INDEXABLE_PATHS.has(pathname);
}

export function robotsTagForRequest(
  hostname: string,
  pathname: string,
): string | null {
  void hostname;
  if (isIndexablePublicPath(pathname)) return null;
  return "noindex, nofollow";
}
