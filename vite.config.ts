import { existsSync } from "node:fs";
import vinext from "vinext";
import { defineConfig, type Plugin } from "vite";
import { finalizeRscAssetsManifest } from "./build/finalize-rsc-assets-manifest";
import { sites } from "./build/sites-vite-plugin";

// macOS Seatbelt blocks FSEvents, so Codex previews need polling for HMR.
const isCodexSeatbeltSandbox = process.env.CODEX_SANDBOX === "seatbelt";

// Used only when wrangler.toml is absent. Binding name matches the Worker code.
const localBindingConfig = {
  main: "./worker/index.ts",
  compatibility_flags: ["nodejs_compat"],
  d1_databases: [
    {
      binding: "DB",
      database_name: "seedjournal",
      database_id: "7dec0e1e-ac67-46ac-9a6a-ad1ab91fae68",
    },
  ],
};

// Prefer the local Wrangler file when it exists. Passing the same compatibility
// flags and bindings inline as well makes the Cloudflare Vite plugin concatenate
// duplicate config entries. The inline fallback keeps clean Sites/CI checkouts
// self-contained when no local Wrangler file is present.
const cloudflareWorkerConfig = existsSync("wrangler.toml")
  ? { configPath: "./wrangler.toml" }
  : { config: localBindingConfig };

function labSurfacesEnabledNow(): boolean {
  if (process.env.SEED_JOURNAL_LAB === "1") return true;
  if (process.argv.includes("dev")) return true;
  if (process.argv.includes("build")) return false;
  return process.env.NODE_ENV !== "production";
}

const LAB_PAGE_IDS = [
  "/app/living-sakura/page.tsx",
  "/app/img2threejs/page.tsx",
  "/app/img2threejs/growth/page.tsx",
  "/app/img2threejs/product/page.tsx",
];

const DESIGN_SYSTEM_PAGE_ID = "/app/design-system/page.tsx";

function excludeLabModulesFromProduction(): Plugin {
  return {
    name: "seedjournal-exclude-lab-modules",
    enforce: "pre",
    transform(code, id) {
      if (labSurfacesEnabledNow()) return null;
      const normalized = id.replaceAll("\\", "/");
      if (LAB_PAGE_IDS.some((page) => normalized.endsWith(page))) {
        return {
          code: `import { notFound } from "next/navigation";
export default function LabDisabledPage() {
  notFound();
}
`,
          map: null,
        };
      }
      if (normalized.endsWith("/features/shell/AppFrame.tsx")) {
        return {
          code: code
            .replace(
              /const labRenderersEnabled = labSurfacesEnabled\(\);/u,
              "const labRenderersEnabled = false;",
            )
            .replace(
              /import\("@\/features\/garden\/SakuraScene"\)/gu,
              'import("@/features/garden/lab-stubs")',
            )
            .replace(
              /import\("@\/features\/garden\/img2threejs\/Img2ThreeSakuraScene"\)/gu,
              'import("@/features/garden/lab-stubs")',
            ),
          map: null,
        };
      }
      return null;
    },
  };
}

function excludeDesignSystemFromProduction(): Plugin {
  return {
    name: "seedjournal-exclude-design-system",
    enforce: "pre",
    transform(_code, id) {
      if (!process.argv.includes("build")) return null;
      const normalized = id.replaceAll("\\", "/");
      if (normalized.endsWith(DESIGN_SYSTEM_PAGE_ID)) {
        return {
          code: `import { notFound } from "next/navigation";
export default function DesignSystemDisabledPage() {
  notFound();
}
`,
          map: null,
        };
      }
      return null;
    },
  };
}

export default defineConfig(async () => {
  // Keep Wrangler and Miniflare state project-local. These are non-secret tool
  // settings; application environment belongs in ignored `.env*` files.
  process.env.WRANGLER_WRITE_LOGS ??= "false";
  process.env.WRANGLER_LOG_PATH ??= ".wrangler/logs";
  process.env.MINIFLARE_REGISTRY_PATH ??= ".wrangler/registry";

  // Wrangler snapshots its log path while the Cloudflare plugin is imported.
  const { cloudflare } = await import("@cloudflare/vite-plugin");

  return {
    server: isCodexSeatbeltSandbox
      ? { watch: { useFsEvents: false, usePolling: true } }
      : undefined,
    plugins: [
      excludeLabModulesFromProduction(),
      excludeDesignSystemFromProduction(),
      vinext(),
      sites(),
      finalizeRscAssetsManifest(),
      cloudflare({
        viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        ...cloudflareWorkerConfig,
      }),
    ],
  };
});
