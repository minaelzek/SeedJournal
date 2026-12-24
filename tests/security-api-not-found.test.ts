import { describe, expect, it } from "vitest";
import {
  apiNotFoundResponse,
  shouldReplaceApiHtmlNotFound,
} from "../lib/http/api-not-found";

describe("unknown API routes", () => {
  it("returns JSON 404 with no-store caching", async () => {
    const response = apiNotFoundResponse();
    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "not_found" },
    });
  });

  it("replaces an HTML 404 on /api paths", () => {
    expect(
      shouldReplaceApiHtmlNotFound(
        new Request("https://seed.example/api/does-not-exist"),
        new Response("<html></html>", {
          status: 404,
          headers: { "content-type": "text/html; charset=utf-8" },
        }),
      ),
    ).toBe(true);
    expect(
      shouldReplaceApiHtmlNotFound(
        new Request("https://seed.example/welcome"),
        new Response("<html></html>", {
          status: 404,
          headers: { "content-type": "text/html; charset=utf-8" },
        }),
      ),
    ).toBe(false);
  });
});
