import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("../", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: [
      "tests/garden-*.test.ts",
      "tests/living-sakura-*.test.ts",
      "tests/livingSakuraFraming.test.ts",
      "tests/lab-surfaces.test.ts",
      "tests/visual-craft.test.ts",
      "tests/design-system.test.ts",
    ],
  },
});
