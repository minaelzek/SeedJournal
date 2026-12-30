import { access, readdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const CLIENT_ASSETS = resolve(ROOT, "dist/client/assets");
const MANIFESTS = [
  resolve(ROOT, "dist/server/__vite_rsc_assets_manifest.js"),
  resolve(ROOT, "dist/server/ssr/__vite_rsc_assets_manifest.js"),
];

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

function referencedAssets(source) {
  return [...source.matchAll(/\/assets\/([A-Za-z0-9._-]+\.(?:js|css|woff2?|png|svg|ico|webp))/g)].map(
    (match) => match[1],
  );
}

const emitted = new Set(await readdir(CLIENT_ASSETS));
const missing = new Set();

for (const manifest of MANIFESTS) {
  if (!(await exists(manifest))) continue;
  const source = await readFile(manifest, "utf8");
  for (const asset of referencedAssets(source)) {
    if (!emitted.has(asset)) missing.add(asset);
  }
}

const unresolved = [];
for (const asset of missing) {
  const cssCompanion = asset.replace(/\.js$/u, ".css");
  const prefix = asset.replace(/-[A-Za-z0-9_-]+\.js$/u, "");
  const hasCssSibling = [...emitted].some(
    (name) => name.startsWith(`${prefix}-`) && name.endsWith(".css"),
  );
  // Vinext can list a CSS side-effect JS chunk in the RSC manifest without
  // emitting that empty JS file. The stylesheet itself is present, and the
  // browser still requests the missing script, which 404s in production.
  if (asset.endsWith(".js") && hasCssSibling) {
    await writeFile(
      resolve(CLIENT_ASSETS, asset),
      "/* CSS side-effect chunk emitted for the RSC asset manifest. */\nexport {};\n",
      "utf8",
    );
    emitted.add(asset);
    console.log(`Emitted missing CSS side-effect chunk ${asset} (${cssCompanion}).`);
    continue;
  }
  unresolved.push(asset);
}

if (unresolved.length > 0) {
  console.error(
    `Production build references client assets that were not emitted:\n${unresolved
      .map((asset) => `- ${asset}`)
      .join("\n")}`,
  );
  process.exit(1);
}
