/**
 * PWA install prompt eligibility. Pure helpers — no React, no nagging.
 * Stored only on this device.
 */

export const INSTALL_DISMISSED_AT_KEY = "seedjournal.install.dismissedAt";
export const INSTALL_COMPLETED_KEY = "seedjournal.install.completed";
export const INSTALL_DISMISS_COOLDOWN_MS = 90 * 24 * 60 * 60 * 1000;
export const INSTALL_PROMPT_DELAY_MS = 1200;

export type InstallStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export interface InstallNavigatorLike {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
  standalone?: boolean;
}

export interface InstallWindowLike {
  matchMedia?: (query: string) => { matches: boolean };
  navigator?: InstallNavigatorLike;
}

export interface InstallEligibilityInput {
  savedReflectionCount: number;
  standalone: boolean;
  completed: boolean;
  dismissedAt: number | null;
  now?: number;
}

export function detectStandaloneDisplay(
  env?: InstallWindowLike | null,
): boolean {
  const nav =
    env?.navigator ??
    (typeof navigator !== "undefined" ? (navigator as InstallNavigatorLike) : undefined);
  if (nav?.standalone === true) return true;

  const matchMedia =
    env?.matchMedia ??
    (typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia.bind(window)
      : undefined);
  if (!matchMedia) return false;

  try {
    return matchMedia("(display-mode: standalone)").matches;
  } catch {
    return false;
  }
}

export function detectIosDevice(
  nav?: InstallNavigatorLike | null,
): boolean {
  const source =
    nav ??
    (typeof navigator !== "undefined" ? (navigator as InstallNavigatorLike) : undefined);
  if (!source) return false;

  const ua = source.userAgent ?? "";
  if (/iP(hone|ad|od)/i.test(ua)) return true;

  // iPadOS 13+ can report as Macintosh while still offering Add to Home Screen.
  const platform = source.platform ?? "";
  const maxTouchPoints = source.maxTouchPoints ?? 0;
  return platform === "MacIntel" && maxTouchPoints > 1;
}

/**
 * iOS Safari, excluding Chrome / Firefox / Edge / Opera on iOS when the UA
 * makes that distinction possible.
 */
export function detectIosSafari(
  nav?: InstallNavigatorLike | null,
): boolean {
  if (!detectIosDevice(nav)) return false;
  const source =
    nav ??
    (typeof navigator !== "undefined" ? (navigator as InstallNavigatorLike) : undefined);
  const ua = source?.userAgent ?? "";
  if (/CriOS|FxiOS|EdgiOS|OPiOS|mercury/i.test(ua)) return false;
  return /Safari/i.test(ua) || /AppleWebKit/i.test(ua);
}

/**
 * iOS browsers that can add a site to the Home Screen. Safari is preferred;
 * other iOS browsers still get the Share → Add to Home Screen hint.
 */
export function canOfferIosHomeScreenHint(
  nav?: InstallNavigatorLike | null,
): boolean {
  return detectIosDevice(nav);
}

export function readInstallDismissedAt(
  storage?: InstallStorage | null,
): number | null {
  const store = resolveStorage(storage);
  if (!store?.getItem) return null;
  try {
    const raw = store.getItem(INSTALL_DISMISSED_AT_KEY);
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

export function readInstallCompleted(
  storage?: InstallStorage | null,
): boolean {
  const store = resolveStorage(storage);
  if (!store?.getItem) return false;
  try {
    return store.getItem(INSTALL_COMPLETED_KEY) === "1";
  } catch {
    return false;
  }
}

export function persistInstallDismissed(
  now = Date.now(),
  storage?: InstallStorage | null,
): void {
  const store = resolveStorage(storage);
  if (!store?.setItem) return;
  try {
    store.setItem(INSTALL_DISMISSED_AT_KEY, String(now));
  } catch {
    // Quota / private mode — fail quiet.
  }
}

export function persistInstallCompleted(
  storage?: InstallStorage | null,
): void {
  const store = resolveStorage(storage);
  if (!store?.setItem) return;
  try {
    store.setItem(INSTALL_COMPLETED_KEY, "1");
  } catch {
    // Quota / private mode — fail quiet.
  }
}

export function wasDismissedWithinCooldown(
  dismissedAt: number | null,
  now = Date.now(),
  cooldownMs = INSTALL_DISMISS_COOLDOWN_MS,
): boolean {
  if (dismissedAt === null) return false;
  if (!Number.isFinite(dismissedAt)) return false;
  return now - dismissedAt < cooldownMs;
}

/**
 * Eligible only after at least one saved reflection, and never while the
 * app is already installed, running standalone, or recently dismissed.
 */
export function isInstallPromptEligible(
  input: InstallEligibilityInput,
): boolean {
  if (input.savedReflectionCount < 1) return false;
  if (input.standalone) return false;
  if (input.completed) return false;
  if (wasDismissedWithinCooldown(input.dismissedAt, input.now ?? Date.now())) {
    return false;
  }
  return true;
}

export function readInstallEligibilityFromEnvironment(
  savedReflectionCount: number,
  env?: InstallWindowLike | null,
  storage?: InstallStorage | null,
  now = Date.now(),
): boolean {
  return isInstallPromptEligible({
    savedReflectionCount,
    standalone: detectStandaloneDisplay(env),
    completed: readInstallCompleted(storage),
    dismissedAt: readInstallDismissedAt(storage),
    now,
  });
}

function resolveStorage(
  storage?: InstallStorage | null,
): InstallStorage | null {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
