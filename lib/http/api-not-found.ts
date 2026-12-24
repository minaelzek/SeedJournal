export function apiNotFoundResponse(): Response {
  return new Response(
    JSON.stringify({
      error: {
        code: "not_found",
        message: "This API path does not exist.",
      },
    }),
    {
      status: 404,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "private, no-store",
        Pragma: "no-cache",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}

export function shouldReplaceApiHtmlNotFound(
  request: Request,
  response: Response,
): boolean {
  const path = new URL(request.url).pathname;
  if (!path.startsWith("/api/")) return false;
  if (response.status !== 404) return false;
  const contentType = response.headers.get("content-type") ?? "";
  return contentType.includes("text/html") || contentType.length === 0;
}
