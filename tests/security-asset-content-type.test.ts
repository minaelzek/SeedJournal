import { describe, expect, it } from "vitest";
import {
  contentTypeForAssetPath,
  isStaticAssetPath,
  withAssetContentType,
} from "../lib/http/asset-content-type";

describe("static asset content types", () => {
  it("treats hashed bundles and brand images as static assets", () => {
    expect(isStaticAssetPath("/assets/framework-CiyC4r-H.js")).toBe(true);
    expect(isStaticAssetPath("/og.svg")).toBe(true);
    expect(isStaticAssetPath("/icon.svg")).toBe(true);
    expect(isStaticAssetPath("/favicon.ico")).toBe(true);
    expect(isStaticAssetPath("/apple-touch-icon.png")).toBe(true);
    expect(isStaticAssetPath("/welcome")).toBe(false);
    expect(isStaticAssetPath("/sw.js")).toBe(true);
    expect(isStaticAssetPath("/offline.html")).toBe(true);
    expect(isStaticAssetPath("/offline")).toBe(true);
    expect(isStaticAssetPath("/manifest.webmanifest")).toBe(false);
    expect(isStaticAssetPath("/robots.txt")).toBe(false);
    expect(isStaticAssetPath("/icons/icon-192.png")).toBe(true);
    expect(isStaticAssetPath("/icons/icon-maskable-512.png")).toBe(true);
    expect(isStaticAssetPath("/favicon.svg")).toBe(true);
    expect(isStaticAssetPath("/splash/apple-splash-1179x2556.png")).toBe(true);
    expect(isStaticAssetPath("/screenshots/narrow-welcome.png")).toBe(true);
  });

  it("fills a missing JavaScript content type", async () => {
    const repaired = withAssetContentType(
      new Response("export default 1", {
        status: 200,
        headers: { "content-type": "application/octet-stream" },
      }),
      "/assets/framework-CiyC4r-H.js",
    );
    expect(repaired.headers.get("content-type")).toBe(
      "text/javascript; charset=utf-8",
    );
    expect(await repaired.text()).toBe("export default 1");
  });

  it("keeps an existing content type", () => {
    const original = new Response("body { color: red }", {
      headers: { "content-type": "text/css" },
    });
    expect(
      withAssetContentType(original, "/assets/index.css").headers.get(
        "content-type",
      ),
    ).toBe("text/css");
  });

  it("maps font and stylesheet extensions", () => {
    expect(contentTypeForAssetPath("/assets/app.css")).toBe(
      "text/css; charset=utf-8",
    );
    expect(contentTypeForAssetPath("/assets/font.woff2")).toBe("font/woff2");
    expect(contentTypeForAssetPath("/favicon.ico")).toBe("image/x-icon");
    expect(contentTypeForAssetPath("/apple-touch-icon.png")).toBe("image/png");
    expect(contentTypeForAssetPath("/icon.svg")).toBe("image/svg+xml");
    expect(contentTypeForAssetPath("/manifest.webmanifest")).toBe(
      "application/manifest+json; charset=utf-8",
    );
  });
});
