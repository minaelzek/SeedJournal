/**
 * Client-only try-before-signup sandbox. Nothing here talks to the server.
 * A kept draft lives in sessionStorage until the signed-in garden opens it.
 */

import { composeGardenReply } from "@/features/reflection/compose";

export const WELCOME_TRY_DRAFT_KEY = "seed-journal:welcome-try-draft";
export const WELCOME_TRY_MAX_CHARS = 480;

export interface WelcomeTryDraft {
  body: string;
  followUp: string;
  kept: boolean;
  savedAt: number;
}

export interface WelcomeTryResult {
  body: string;
  followUp: string;
  petalBloomed: boolean;
}

export function normalizeTryBody(raw: string): string {
  return raw
    .replace(/\r\n?/gu, "\n")
    .replace(/[^\S\n]+/gu, " ")
    .replace(/\n{3,}/gu, "\n\n")
    .trim()
    .slice(0, WELCOME_TRY_MAX_CHARS);
}

export function canOfferTryFollowUp(raw: string): boolean {
  const body = normalizeTryBody(raw);
  const words = body.split(/\s+/u).filter(Boolean);
  return words.length >= 3 && body.length >= 12;
}

export function offerTryReflection(raw: string): WelcomeTryResult | null {
  const body = normalizeTryBody(raw);
  if (!canOfferTryFollowUp(body)) return null;
  const reply = composeGardenReply({
    text: body,
    renderedPrompt: "Write one or two honest sentences.",
    turn: 1,
  });
  const followUp =
    reply.renderedText.trim() ||
    "What about this is still sitting with you?";
  return {
    body,
    followUp,
    petalBloomed: true,
  };
}

export function readWelcomeTryDraft(
  storage?: Pick<Storage, "getItem"> | null,
): WelcomeTryDraft | null {
  const store = resolveStorage(storage);
  if (!store?.getItem) return null;
  try {
    const raw = store.getItem?.(WELCOME_TRY_DRAFT_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const draft = parsed as Partial<WelcomeTryDraft>;
    if (typeof draft.body !== "string" || !draft.body.trim()) return null;
    return {
      body: normalizeTryBody(draft.body),
      followUp: typeof draft.followUp === "string" ? draft.followUp : "",
      kept: draft.kept === true,
      savedAt: typeof draft.savedAt === "number" ? draft.savedAt : 0,
    };
  } catch {
    return null;
  }
}

export function writeWelcomeTryDraft(
  draft: Omit<WelcomeTryDraft, "savedAt"> & { savedAt?: number },
  storage?: Pick<Storage, "setItem"> | null,
): void {
  const store = resolveStorage(storage);
  if (!store?.setItem) return;
  const body = normalizeTryBody(draft.body);
  if (!body) return;
  try {
    store.setItem?.(
      WELCOME_TRY_DRAFT_KEY,
      JSON.stringify({
        body,
        followUp: draft.followUp ?? "",
        kept: draft.kept === true,
        savedAt: draft.savedAt ?? Date.now(),
      } satisfies WelcomeTryDraft),
    );
  } catch {
    // Private mode / quota — fail quiet.
  }
}

export function clearWelcomeTryDraft(
  storage?: Pick<Storage, "removeItem"> | null,
): void {
  const store = resolveStorage(storage);
  if (!store?.removeItem) return;
  try {
    store.removeItem?.(WELCOME_TRY_DRAFT_KEY);
  } catch {
    // Ignore blocked storage.
  }
}

export function consumeKeptWelcomeTryDraft(
  storage?: Pick<Storage, "getItem" | "removeItem"> | null,
): WelcomeTryDraft | null {
  const draft = readWelcomeTryDraft(storage);
  if (!draft?.kept) return null;
  return draft;
}

function resolveStorage(
  storage?: Partial<Pick<Storage, "getItem" | "setItem" | "removeItem">> | null,
): Partial<Pick<Storage, "getItem" | "setItem" | "removeItem">> | null {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}
