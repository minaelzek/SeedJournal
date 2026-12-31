#!/usr/bin/env node
/**
 * Drop phantom JS URLs left by `@vitejs/plugin-rsc` 0.5.26, then fail if any
 * remaining `/assets/` reference is missing from the client build.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = process.cwd();
const clientRoot = resolve(root, "dist/client");
const manifests = [
  "dist/server/__vite_rsc_assets_manifest.js",
  "dist/server/ssr/__vite_rsc_assets_manifest.js",
];

function rewriteManifest(relative) {
  const manifestPath = resolve(root, relative);
  if (!existsSync(manifestPath)) return;
  const original = readFileSync(manifestPath, "utf8");
  const next = original.replace(/\/assets\/[A-Za-z0-9._-]+\.(?:js|mjs)/g, (url) => {
    return existsSync(resolve(clientRoot, url.slice(1))) ? url : "";
  });
  const cleaned = next
    .replace(/,(\s*)""/g, "")
    .replace(/"",(\s*)/g, "")
    .replace(/"\s*"/g, '""');
  if (cleaned !== original) writeFileSync(manifestPath, cleaned);
}

for (const relative of manifests) rewriteManifest(relative);

const missing = [];
const referenced = new Set();

for (const relative of manifests) {
  const manifestPath = resolve(root, relative);
  if (!existsSync(manifestPath)) {
    missing.push(`${relative} (manifest file is missing)`);
    continue;
  }
  const source = readFileSync(manifestPath, "utf8");
  for (const match of source.matchAll(/\/assets\/[A-Za-z0-9._-]+\.[A-Za-z0-9]+/g)) {
    const url = match[0];
    referenced.add(url);
    const filePath = resolve(clientRoot, url.slice(1));
    if (!existsSync(filePath)) {
      missing.push(`${relative} -> ${url}`);
    }
  }
}

if (!existsSync(clientRoot) || !statSync(clientRoot).isDirectory()) {
  missing.push("dist/client (client output is missing)");
} else {
  const assetsDir = join(clientRoot, "assets");
  if (!existsSync(assetsDir) || readdirSync(assetsDir).length === 0) {
    missing.push("dist/client/assets (no hashed client assets)");
  }
}

if (referenced.size === 0) {
  missing.push("RSC manifests referenced no /assets/ URLs");
}

if (missing.length > 0) {
  console.error("RSC asset manifest is inconsistent with the client build:");
  for (const entry of missing) console.error(`  - ${entry}`);
  process.exit(1);
}

console.log(
  `RSC asset manifests match the client build (${referenced.size} referenced files).`,
);
