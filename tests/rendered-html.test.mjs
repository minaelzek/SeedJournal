import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

test("ships Seed Journal product metadata and protected routes", async () => {
  const [page, layout, packageJson, hosting, wrangler] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    readFile(new URL("../.openai/hosting.json", import.meta.url), "utf8"),
    readFile(new URL("../wrangler.toml", import.meta.url), "utf8"),
  ]);

  assert.match(page, /ProtectedSeedJournal/);
  assert.match(layout, /Seed Journal/);
  assert.match(
    layout,
    /A private reflection journal\. Write a page, meet a gentle follow-up, and watch a living sakura grow\./,
  );
  assert.match(layout, /\/og\.png/);
  assert.doesNotMatch(layout, /next\/headers/);
  assert.match(layout, /next\/font\/local/);
  assert.match(layout, /\/icon\.svg/);
  assert.match(layout, /\/favicon\.ico/);
  assert.match(layout, /\/favicon\.svg/);
  assert.match(layout, /\/apple-touch-icon\.png/);
  assert.match(layout, /viewportFit:\s*"cover"|viewport-fit=cover/);
  assert.doesNotMatch(page, /SkeletonPreview|codex-preview/);
  assert.doesNotMatch(layout, /Starter Project|codex-preview/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  const hostingRecord = JSON.parse(hosting);
  assert.equal(hostingRecord.deploy_target, false);
  assert.equal(hostingRecord.d1, null);
  assert.match(wrangler, /binding = "DB"/);
  assert.match(
    wrangler,
    /database_id = "7dec0e1e-ac67-46ac-9a6a-ad1ab91fae68"/,
  );
  assert.match(wrangler, /binding = "ASSETS"/);
  assert.match(wrangler, /html_handling = "none"/);
  assert.match(wrangler, /"\/assets\/\*"/);
  assert.doesNotMatch(wrangler, /run_worker_first = true/);
  assert.match(wrangler, /preview_urls = true/);
  assert.match(wrangler, /\[observability\]/);
});

test("includes privacy, reflection, and garden production surfaces", async () => {
  await Promise.all(
    [
      "app/api/bootstrap/route.ts",
      "app/api/entries/[id]/complete/route.ts",
      "db/schema.ts",
      "drizzle/0000_uneven_mesmero.sql",
      "features/app/SeedJournalApp.tsx",
      "features/reflection/engine.ts",
      "features/journal/JournalRitual.tsx",
      "features/garden/SakuraScene.tsx",
      "features/archive/ArchiveView.tsx",
      "lib/crypto/vault.ts",
      "public/og.png",
      "public/icon.svg",
      "public/favicon.ico",
      "public/favicon.svg",
      "public/apple-touch-icon.png",
      "public/icons/icon-maskable-512.png",
      "public/icons/icon-monochrome-512.png",
      "public/screenshots/narrow-welcome.png",
      "public/screenshots/wide-welcome.png",
      "app/icon.svg",
      "features/brand/SeedJournalMark.tsx",
      "app/robots.ts",
      "lib/lab-surfaces.ts",
      "app/terms/page.tsx",
      "app/api/account/restore/route.ts",
      "app/api/health/route.ts",
      "drizzle/0003_harden_accounts.sql",
      "drizzle/0004_rate_limits.sql",
      "SECURITY.md",
      "app/api/auth/nonce/route.ts",
      "lib/auth/oauth-nonce.ts",
      "lib/storage/restore.ts",
      "app/manifest.ts",
      "lib/http/asset-content-type.ts",
      "public/sw.js",
      "public/offline.html",
      "app/fonts/inter-latin.woff2",
      "app/fonts/newsreader-latin.woff2",
      "features/app/SettingsScreen.tsx",
      "lib/storage/editing-channel.ts",
    ].map((path) => access(new URL(`../${path}`, import.meta.url))),
  );

  const [livingLab, imgLab, robots, assetContentType, webManifest] =
    await Promise.all([
      readFile(new URL("../app/living-sakura/page.tsx", import.meta.url), "utf8"),
      readFile(new URL("../app/img2threejs/page.tsx", import.meta.url), "utf8"),
      readFile(new URL("../app/robots.ts", import.meta.url), "utf8"),
      readFile(
        new URL("../lib/http/asset-content-type.ts", import.meta.url),
        "utf8",
      ),
      readFile(new URL("../app/manifest.ts", import.meta.url), "utf8"),
    ]);
  assert.match(livingLab, /labSurfacesEnabled/);
  assert.match(livingLab, /notFound/);
  assert.match(imgLab, /labSurfacesEnabled/);
  assert.match(robots, /\/living-sakura/);
  assert.match(robots, /\/img2threejs/);
  assert.match(webManifest, /Seed Journal/);
  assert.doesNotMatch(
    assetContentType,
    /pathname === "\/manifest\.webmanifest"/,
  );

  await assert.rejects(
    access(new URL("../app/_sites-preview/SkeletonPreview.tsx", import.meta.url)),
  );
});
