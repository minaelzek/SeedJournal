import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";

const MANIFEST_PATHS = [
  "dist/server/__vite_rsc_assets_manifest.js",
  "dist/server/ssr/__vite_rsc_assets_manifest.js",
];

const ASSET_JS_URL = /\/assets\/[A-Za-z0-9._-]+\.(?:js|mjs)/g;

/**
 * `@vitejs/plugin-rsc` 0.5.26 writes the RSC assets manifest during the client
 * `generateBundle` pass, before Vite drops CSS-only JS facades. A stylesheet
 * such as `garden.css` then appears as `/assets/garden-*.js` even though the
 * client output only emitted `/assets/garden-*.css`. Signed-in views preload
 * that phantom URL and the Worker returns 404.
 *
 * vinext 0.0.50 still expects `bootstrapScriptContent` in the manifest, which
 * plugin-rsc removed in 0.5.33, so the production fix is to drop missing JS
 * URLs after the client files are on disk rather than jumping the RSC plugin.
 */
export function finalizeRscAssetsManifest(): Plugin {
  let root = process.cwd();

  return {
    name: "seedjournal-finalize-rsc-assets-manifest",
    apply: "build",
    configResolved(config) {
      root = config.root;
    },
    closeBundle: {
      order: "post",
      handler() {
        rewriteManifests(root);
      },
    },
  };
}

export function rewriteManifests(root: string): {
  removed: string[];
} {
  const clientRoot = resolve(root, "dist/client");
  const removed = new Set<string>();

  for (const relative of MANIFEST_PATHS) {
    const manifestPath = resolve(root, relative);
    if (!existsSync(manifestPath)) continue;
    const original = readFileSync(manifestPath, "utf8");
    const next = original.replace(ASSET_JS_URL, (url: string) => {
      const filePath = resolve(clientRoot, url.slice(1));
      if (existsSync(filePath)) return url;
      removed.add(url);
      return "";
    });
    const cleaned = stripEmptyArrayEntries(next);
    if (cleaned !== original) writeFileSync(manifestPath, cleaned);
  }

  return { removed: [...removed] };
}

function stripEmptyArrayEntries(source: string): string {
  return source
    .replace(/,(\s*)""/g, "")
    .replace(/"",(\s*)/g, "")
    .replace(/"\s*"/g, '""');
}
