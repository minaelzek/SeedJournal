import { describe, expect, it } from "vitest";
import { withStaticAssetCache } from "../lib/http/asset-cache";
import { robotsTagForRequest } from "../lib/http/crawl-policy";
import { resolveRequestId } from "../lib/http/request-logging";
import { rewriteManifests } from "../build/finalize-rsc-assets-manifest";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

describe("platform runtime contracts", () => {
  it("marks hashed assets immutable and keeps the service worker revalidated", () => {
    const hashed = withStaticAssetCache(
      new Response("ok", { headers: { "content-type": "text/javascript" } }),
      "/assets/framework-D1QRJwqy.js",
    );
    expect(hashed.headers.get("cache-control")).toBe(
      "public, max-age=31536000, immutable",
    );

    const worker = withStaticAssetCache(
      new Response("ok", { headers: { "content-type": "text/javascript" } }),
      "/sw.js",
    );
    expect(worker.headers.get("cache-control")).toBe(
      "public, max-age=0, must-revalidate",
    );
  });

  it("lets public welcome pages be indexed and keeps the journal private", () => {
    expect(
      robotsTagForRequest("seed-journal.example.workers.dev", "/welcome"),
    ).toBeNull();
    expect(
      robotsTagForRequest("seed-journal.example.workers.dev", "/journal"),
    ).toBe("noindex, nofollow");
  });

  it("reuses a well-formed incoming request id", () => {
    const request = new Request("https://seed.example/welcome", {
      headers: { "X-Request-ID": "req-12345678" },
    });
    expect(resolveRequestId(request)).toBe("req-12345678");
  });

  it("drops phantom JS URLs from the RSC asset manifest", () => {
    const root = mkdtempSync(join(tmpdir(), "sj-manifest-"));
    mkdirSync(join(root, "dist/client/assets"), { recursive: true });
    mkdirSync(join(root, "dist/server/ssr"), { recursive: true });
    writeFileSync(join(root, "dist/client/assets/garden-De3k8iTL.css"), "body{}");
    writeFileSync(join(root, "dist/client/assets/index-CQdEH0e9.js"), "export {}");
    const manifest = `export default {
  "clientReferenceDeps": {
    "abc": {
      "js": [
        "/assets/index-CQdEH0e9.js",
        "/assets/garden-B6PRgYR0.js"
      ],
      "css": [
        "/assets/garden-De3k8iTL.css"
      ]
    }
  }
};
`;
    writeFileSync(join(root, "dist/server/__vite_rsc_assets_manifest.js"), manifest);
    writeFileSync(join(root, "dist/server/ssr/__vite_rsc_assets_manifest.js"), manifest);

    const result = rewriteManifests(root);
    expect(result.removed).toContain("/assets/garden-B6PRgYR0.js");
    const rewritten = readFileSync(
      join(root, "dist/server/__vite_rsc_assets_manifest.js"),
      "utf8",
    );
    expect(rewritten).toContain("/assets/index-CQdEH0e9.js");
    expect(rewritten).toContain("/assets/garden-De3k8iTL.css");
    expect(rewritten).not.toContain("/assets/garden-B6PRgYR0.js");
  });
});
