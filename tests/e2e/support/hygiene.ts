import type { Page, Response } from "@playwright/test";

const IGNORED_CONSOLE = [
  /Download the React DevTools/i,
  /Third-party cookie/i,
  /WebGL.*swiftshader/i,
  /Failed to load resource: the server responded with a status of (401|403|404|429)/i,
  /An SSL certificate error occurred when fetching the script/i,
];

export interface HygieneState {
  consoleErrors: string[];
  pageErrors: string[];
  failedAssets: string[];
}

export function attachHygiene(page: Page): HygieneState {
  const state: HygieneState = {
    consoleErrors: [],
    pageErrors: [],
    failedAssets: [],
  };

  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (IGNORED_CONSOLE.some((pattern) => pattern.test(text))) return;
    state.consoleErrors.push(text);
  });
  page.on("pageerror", (error) => {
    state.pageErrors.push(error.message);
  });
  page.on("response", (response) => {
    if (!isSameOriginAsset(page, response)) return;
    if (response.status() >= 400) {
      state.failedAssets.push(`${response.status()} ${response.url()}`);
    }
  });

  return state;
}

function isSameOriginAsset(page: Page, response: Response): boolean {
  try {
    const url = new URL(response.url());
    const origin = new URL(page.url() === "about:blank" ? response.url() : page.url())
      .origin;
    if (url.origin !== origin && !url.href.startsWith(origin)) {
      const pageOrigin = page.url().startsWith("http")
        ? new URL(page.url()).origin
        : url.origin;
      if (url.origin !== pageOrigin) return false;
    }
    if (url.pathname.startsWith("/api/")) return false;
    if (response.request().resourceType() === "document") return false;
    return (
      url.pathname.startsWith("/assets/") ||
      url.pathname.startsWith("/fonts/") ||
      /\.(?:js|css|woff2?|png|jpe?g|svg|ico|webp|webmanifest)$/i.test(
        url.pathname,
      )
    );
  } catch {
    return false;
  }
}

export function assertHygiene(state: HygieneState, screen: string): void {
  const problems = [
    ...state.pageErrors.map((item) => `pageerror: ${item}`),
    ...state.consoleErrors.map((item) => `console: ${item}`),
    ...state.failedAssets.map((item) => `asset: ${item}`),
  ];
  if (problems.length > 0) {
    throw new Error(`${screen} hygiene failures:\n${problems.join("\n")}`);
  }
}
