const PUBLIC_DOCUMENT_PATHS = new Set(["/welcome", "/privacy", "/terms"]);

export const PUBLIC_DOCUMENT_CACHE_CONTROL =
  "public, s-maxage=300, stale-while-revalidate=86400";

export function isPublicDocumentPath(pathname: string): boolean {
  if (PUBLIC_DOCUMENT_PATHS.has(pathname)) return true;
  return pathname === "/welcome/" || pathname === "/privacy/" || pathname === "/terms/";
}

function hasAuthCookie(request: Request): boolean {
  const cookie = request.headers.get("cookie") ?? "";
  return /(?:^|;\s*)(?:__Host-seedjournal-session|seedjournal-session)=/u.test(
    cookie,
  );
}

/**
 * Edge-cache anonymous public HTML. Skip when the request carries a session
 * cookie or the response sets cookies, so authenticated state never lands in
 * a shared cache.
 */
export function withPublicDocumentCache(
  request: Request,
  response: Response,
): Response {
  if (request.method !== "GET" && request.method !== "HEAD") return response;
  if (response.status !== 200) return response;
  const url = new URL(request.url);
  if (!isPublicDocumentPath(url.pathname)) return response;
  const contentType = response.headers.get("content-type");
  if (!contentType?.toLowerCase().includes("text/html")) return response;
  if (response.headers.getSetCookie().length > 0) return response;
  if (hasAuthCookie(request)) return response;

  const headers = new Headers(response.headers);
  headers.set("Cache-Control", PUBLIC_DOCUMENT_CACHE_CONTROL);
  headers.delete("Pragma");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
