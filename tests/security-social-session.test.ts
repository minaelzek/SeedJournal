import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CSRF_COOKIE,
  CSRF_HEADER,
  issueCsrf,
} from "../app/api/_shared/http";
import { createOauthNonce, OAUTH_NONCE_COOKIE_DEV } from "../lib/auth/oauth-nonce";

const state = vi.hoisted(() => ({
  verified: [] as Array<{ provider: string; token: string; nonce: string }>,
  rotated: 0,
}));

vi.mock("@/lib/auth/account", () => ({
  isSocialProvider: (value: string) => value === "google" || value === "apple",
  resolveSocialAccount: vi.fn(async () => ({
    id: "acct-social",
    email: "gardener@example.com",
    displayName: "Gardener",
  })),
}));
vi.mock("@/lib/auth/account-key", () => ({
  ensureAccountDataKey: vi.fn(async () => "key"),
}));
vi.mock("@/lib/auth/session", () => ({
  createAccountSession: vi.fn(async () => "social-session-token"),
  rotatePresentedSessions: vi.fn(async () => {
    state.rotated += 1;
  }),
  sessionSetCookieHeader: vi.fn(
    () => "seedjournal-session=social-session-token; HttpOnly",
  ),
}));
vi.mock("@/lib/auth/social", () => ({
  SocialAuthError: class SocialAuthError extends Error {},
  verifySocialIdToken: vi.fn(
    async (provider: string, token: string, nonce: string) => {
      state.verified.push({ provider, token, nonce });
      return {
        provider,
        subject: "sub-1",
        email: "gardener@example.com",
        emailVerified: true,
      };
    },
  ),
}));

import { POST } from "../app/api/auth/social/route";

beforeEach(() => {
  state.verified = [];
  state.rotated = 0;
});

afterEach(() => {
  vi.clearAllMocks();
});

function socialRequest(nonceCookie?: string): Request {
  const issued = issueCsrf(new Request("https://seed.example/api/auth/csrf"));
  const cookies = [`${CSRF_COOKIE}=${issued.token}`];
  if (nonceCookie) cookies.push(`${OAUTH_NONCE_COOKIE_DEV}=${nonceCookie}`);
  return new Request("https://seed.example/api/auth/social", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://seed.example",
      "sec-fetch-site": "same-origin",
      cookie: cookies.join("; "),
      [CSRF_HEADER]: issued.token,
    },
    body: JSON.stringify({ provider: "google", idToken: "header.payload.sig" }),
  });
}

describe("social sign-in", () => {
  it("rejects a token when the nonce cookie is missing", async () => {
    const response = await POST(socialRequest());
    expect(response.status).toBe(401);
    expect(state.verified).toEqual([]);
    expect(state.rotated).toBe(0);
  });

  it("verifies the ID token against the cookie nonce and rotates the session", async () => {
    const nonce = createOauthNonce();
    const response = await POST(socialRequest(nonce));
    expect(response.status).toBe(200);
    expect(state.verified).toEqual([
      { provider: "google", token: "header.payload.sig", nonce },
    ]);
    expect(state.rotated).toBe(1);
    const cookies = response.headers.getSetCookie().join("\n");
    expect(cookies).toContain("seedjournal-session=social-session-token");
    expect(cookies).toContain("seedjournal-oauth-nonce=");
    expect(cookies).toContain("Max-Age=0");
  });
});
