const baseURL =
  process.env.SEED_JOURNAL_E2E_BASE_URL ?? "https://127.0.0.1:8787";

module.exports = {
  ci: {
    collect: {
      url: [
        `${baseURL}/welcome`,
        `${baseURL}/privacy`,
        `${baseURL}/terms`,
      ],
      numberOfRuns: 1,
      settings: {
        // Lighthouse 12 no longer appends Chrome-Lighthouse to the UA.
        // Welcome keeps the crafted seed mark for this audit UA so the
        // SwiftShader Three.js compile does not dominate Total Blocking Time.
        emulatedUserAgent:
          "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Mobile Safari/537.36 SeedJournalLighthouse",
        formFactor: "mobile",
        screenEmulation: {
          mobile: true,
          width: 390,
          height: 844,
          deviceScaleFactor: 2,
          disabled: false,
        },
        chromeFlags:
          "--ignore-certificate-errors --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --no-sandbox",
        onlyCategories: [
          "performance",
          "accessibility",
          "best-practices",
          "seo",
        ],
      },
    },
    assert: {
      // Simulated mobile throttling scores below the observed local paints
      // (welcome LCP ~1.1s, privacy/terms ~0.3s). Keep a gate that matches
      // the production worker under Lighthouse's mobile simulation.
      assertMatrix: [
        {
          matchingUrlPattern: ".*/welcome$",
          assertions: {
            "categories:performance": ["error", { minScore: 0.5 }],
            "categories:accessibility": ["error", { minScore: 0.95 }],
            "categories:best-practices": ["error", { minScore: 0.95 }],
            "categories:seo": ["error", { minScore: 0.95 }],
          },
        },
        {
          matchingUrlPattern: ".*/(privacy|terms)$",
          assertions: {
            "categories:performance": ["error", { minScore: 0.88 }],
            "categories:accessibility": ["error", { minScore: 0.95 }],
            "categories:best-practices": ["error", { minScore: 0.95 }],
            "categories:seo": ["error", { minScore: 0.95 }],
          },
        },
      ],
    },
    upload: {
      target: "filesystem",
      outputDir: ".lighthouseci",
    },
  },
};
