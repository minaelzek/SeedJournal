const FONT_PRELOAD_PATTERN = /(?:^|,)\s*<[^>]+>\s*;[^,]*\bas\s*=\s*font\b/iu;

export function isHtmlContentType(contentType: string | null): boolean {
  return Boolean(contentType?.toLowerCase().includes("text/html"));
}

export function shouldStripFontPreloadHeaders(input: {
  status: number;
  contentType: string | null;
}): boolean {
  if (input.status === 404) return true;
  return !isHtmlContentType(input.contentType);
}

/**
 * Drop `Link: ... as=font` preload hints from non-HTML and 404 responses so
 * caches and crawlers do not fetch unused font files.
 */
export function stripFontPreloadHeaders(response: Response): Response {
  const link = response.headers.get("Link") ?? response.headers.get("link");
  if (!link || !FONT_PRELOAD_PATTERN.test(`,${link}`)) return response;

  const kept = link
    .split(/,(?=\s*<)/u)
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && !/\bas\s*=\s*font\b/iu.test(part));

  const headers = new Headers(response.headers);
  if (kept.length === 0) headers.delete("Link");
  else headers.set("Link", kept.join(", "));

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
