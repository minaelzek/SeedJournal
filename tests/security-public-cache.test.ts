import { describe, expect, it } from "vitest";
import {
  PUBLIC_DOCUMENT_CACHE_CONTROL,
  withPublicDocumentCache,
} from "../lib/http/public-cache";
import {
  shouldStripFontPreloadHeaders,
  stripFontPreloadHeaders,
} from "../lib/http/font-preload-headers";

describe("public document cache", () => {
  it("marks anonymous welcome HTML as edge-cacheable", () => {
    const cached = withPublicDocumentCache(
      new Request("https://seed.example/welcome"),
      new Response("<html></html>", {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store, must-revalidate",
        },
      }),
    );
    expect(cached.headers.get("cache-control")).toBe(
      PUBLIC_DOCUMENT_CACHE_CONTROL,
    );
  });

  it("does not cache welcome HTML when a session cookie is present", () => {
    const cached = withPublicDocumentCache(
      new Request("https://seed.example/welcome", {
        headers: { cookie: "__Host-seedjournal-session=abc" },
      }),
      new Response("<html></html>", {
        headers: { "content-type": "text/html; charset=utf-8" },
      }),
    );
    expect(cached.headers.get("cache-control")).toBeNull();
  });

  it("leaves private journal routes uncached", () => {
    const cached = withPublicDocumentCache(
      new Request("https://seed.example/journal"),
      new Response("<html></html>", {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "private, no-store",
        },
      }),
    );
    expect(cached.headers.get("cache-control")).toBe("private, no-store");
  });
});

describe("font preload Link headers", () => {
  it("strips font preloads from non-HTML and 404 responses", () => {
    expect(
      shouldStripFontPreloadHeaders({
        status: 404,
        contentType: "text/html; charset=utf-8",
      }),
    ).toBe(true);
    expect(
      shouldStripFontPreloadHeaders({
        status: 200,
        contentType: "text/javascript; charset=utf-8",
      }),
    ).toBe(true);
    expect(
      shouldStripFontPreloadHeaders({
        status: 200,
        contentType: "text/html; charset=utf-8",
      }),
    ).toBe(false);

    const stripped = stripFontPreloadHeaders(
      new Response("missing", {
        status: 404,
        headers: {
          "content-type": "text/html; charset=utf-8",
          Link: "</assets/inter.woff2>; rel=preload; as=font; type=font/woff2; crossorigin, </assets/app.js>; rel=modulepreload",
        },
      }),
    );
    expect(stripped.headers.get("link")).toBe(
      "</assets/app.js>; rel=modulepreload",
    );
  });
});
