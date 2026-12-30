const CONTENT_TYPES: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".html": "text/html; charset=utf-8",
};

export function isStaticAssetPath(pathname: string): boolean {
  return (
    pathname.startsWith("/assets/") ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/splash/") ||
    pathname.startsWith("/screenshots/") ||
    pathname.startsWith("/brand/") ||
    pathname === "/og.png" ||
    pathname === "/og.svg" ||
    pathname === "/favicon.ico" ||
    pathname === "/favicon.svg" ||
    pathname === "/icon.svg" ||
    pathname === "/apple-touch-icon.png" ||
    pathname === "/sw.js" ||
    pathname === "/offline.html" ||
    pathname === "/offline"
  );
}

export function contentTypeForAssetPath(pathname: string): string | undefined {
  const slash = pathname.lastIndexOf("/");
  const file = slash >= 0 ? pathname.slice(slash + 1) : pathname;
  const dot = file.lastIndexOf(".");
  if (dot < 0) return undefined;
  return CONTENT_TYPES[file.slice(dot).toLowerCase()];
}

export function withAssetContentType(
  response: Response,
  pathname: string,
): Response {
  const current = response.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
  const contentType = contentTypeForAssetPath(pathname);
  if (!contentType) return response;
  if (current && current !== "text/plain" && current !== "application/octet-stream") {
    return response;
  }
  const headers = new Headers(response.headers);
  headers.set("Content-Type", contentType);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
