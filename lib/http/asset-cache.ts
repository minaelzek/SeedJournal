const HASHED_ASSET = /^\/assets\/[^/]+-[A-Za-z0-9_-]{6,}\.[A-Za-z0-9]+$/;

export const IMMUTABLE_ASSET_CACHE_CONTROL =
  "public, max-age=31536000, immutable";

export const REVALIDATE_STATIC_CACHE_CONTROL =
  "public, max-age=0, must-revalidate";

export function withStaticAssetCache(
  response: Response,
  pathname: string,
): Response {
  if (response.status !== 200 && response.status !== 304) return response;

  const headers = new Headers(response.headers);
  if (HASHED_ASSET.test(pathname) || pathname.endsWith(".woff2")) {
    headers.set("Cache-Control", IMMUTABLE_ASSET_CACHE_CONTROL);
  } else if (
    pathname === "/sw.js" ||
    pathname === "/manifest.webmanifest" ||
    pathname === "/robots.txt" ||
    pathname === "/offline.html" ||
    pathname === "/offline"
  ) {
    headers.set("Cache-Control", REVALIDATE_STATIC_CACHE_CONTROL);
  } else if (
    pathname === "/og.png" ||
    pathname === "/favicon.ico" ||
    pathname === "/icon.svg" ||
    pathname === "/apple-touch-icon.png" ||
    pathname.startsWith("/icons/")
  ) {
    headers.set("Cache-Control", "public, max-age=86400");
  } else {
    return response;
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
