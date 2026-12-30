import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("performance source contracts", () => {
  it("lazy-loads the welcome sakura scene instead of statically importing Three.js", () => {
    const welcome = readFileSync(
      resolve("app/welcome/WelcomeLivingCompanion.tsx"),
      "utf8",
    );
    expect(welcome).toContain("lazy(");
    expect(welcome).toContain(
      'import("@/features/garden/living-sakura/LivingSakuraScene")',
    );
    expect(welcome).not.toMatch(
      /import \{ LivingSakuraScene \} from "@\/features\/garden\/living-sakura\/LivingSakuraScene"/,
    );
    expect(welcome).toContain("prefersReducedMotion");
    expect(welcome).toContain("canUseWebGL");
  });

  it("resolves welcome auth providers on the server", () => {
    const page = readFileSync(resolve("app/welcome/page.tsx"), "utf8");
    const signIn = readFileSync(resolve("app/welcome/WelcomeSignIn.tsx"), "utf8");
    expect(page).toContain("resolveWelcomeAuthProviders");
    expect(page).toContain("initialProviders={providers}");
    expect(signIn).not.toContain("/api/auth/providers");
    expect(signIn).not.toContain("Opening the gate");
  });

  it("pauses living WebGL when hidden, off-screen, or reduced-motion", () => {
    const scene = readFileSync(
      resolve("features/garden/living-sakura/LivingSakuraScene.tsx"),
      "utf8",
    );
    const product = readFileSync(
      resolve("features/garden/living-sakura/LivingProductGarden.tsx"),
      "utf8",
    );
    expect(scene).toContain('frameloop={pauseLoop ? "demand" : "always"}');
    expect(scene).toContain("visibilitychange");
    expect(scene).toContain("IntersectionObserver");
    expect(product).toContain("useSyncExternalStore");
  });

  it("lazy-loads the living sakura scene at the product garden mount", () => {
    const garden = readFileSync(
      resolve("features/garden/living-sakura/LivingSakuraGarden.tsx"),
      "utf8",
    );
    expect(garden).toContain("lazy(");
    expect(garden).toContain('import("./LivingSakuraScene")');
    expect(garden).not.toMatch(
      /import \{ LivingSakuraScene \} from "\.\/LivingSakuraScene"/,
    );
  });

  it("does not read request headers in root metadata", () => {
    const layout = readFileSync(resolve("app/layout.tsx"), "utf8");
    expect(layout).not.toContain("next/headers");
    expect(layout).not.toContain("generateMetadata");
    expect(layout).toContain("next/font/local");
    expect(layout).toContain("inter-latin.woff2");
    expect(layout).toContain("newsreader-latin.woff2");
  });
});
