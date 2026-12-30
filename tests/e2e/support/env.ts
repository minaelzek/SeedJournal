export const PREVIEW_KEY =
  process.env.SEED_JOURNAL_PREVIEW_KEY ??
  "seed-journal-e2e-preview-key-32chars";

export const E2E_BASE_URL =
  process.env.SEED_JOURNAL_E2E_BASE_URL ?? "https://127.0.0.1:8787";

export const FROZEN_NOW = new Date("2026-06-15T15:00:00.000Z");

export const JOURNAL_BODY =
  "Today I noticed a quieter hour after the rain, and I want to keep that gentleness.";

export const JOURNAL_TAG = "rain-hour";
