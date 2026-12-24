const PUBLIC_DOCUMENT_PATHS = new Set(["/welcome", "/privacy", "/terms"]);

export const PUBLIC_DOCUMENT_CACHE_CONTROL = "private, no-cache";

export function isPublicDocumentPath(pathname: string): boolean {
  if (PUBLIC_DOCUMENT_PATHS.has(pathname)) return true;
  return pathname === "/welcome/" || pathname === "/privacy/" || pathname === "/terms/";
}

/**
 * Nonce-bearing public HTML must never sit in a shared cache. A reused
 * response would replay one visitor's CSP nonce for another.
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

  const headers = new Headers(response.headers);
  headers.set("Cache-Control", PUBLIC_DOCUMENT_CACHE_CONTROL);
  headers.set("Vary", "Cookie");
  headers.delete("Pragma");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
