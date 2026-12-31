import { afterEach, describe, expect, it } from "vitest";
import {
  createOauthNonce,
  isOauthNonce,
  OAUTH_NONCE_COOKIE_DEV,
  OAUTH_NONCE_COOKIE_PROD,
  oauthNonceClearCookieHeaders,
  oauthNonceMatches,
  oauthNonceSetCookieHeader,
  readOauthNonceFromRequest,
} from "../lib/auth/oauth-nonce";
import { GET } from "../app/api/auth/nonce/route";

const originalNodeEnv = process.env.NODE_ENV;
const mutableEnv = process.env as Record<string, string | undefined>;

afterEach(() => {
  if (originalNodeEnv === undefined) delete mutableEnv.NODE_ENV;
  else mutableEnv.NODE_ENV = originalNodeEnv;
});

describe("OAuth nonce", () => {
  it("issues a 32-byte base64url nonce", () => {
    const nonce = createOauthNonce();
    expect(isOauthNonce(nonce)).toBe(true);
    expect(isOauthNonce("short")).toBe(false);
  });

  it("sets an HttpOnly SameSite cookie and prefers the host cookie", () => {
    mutableEnv.NODE_ENV = "production";
    const nonce = createOauthNonce();
    const header = oauthNonceSetCookieHeader(nonce);
    expect(header).toContain(`${OAUTH_NONCE_COOKIE_PROD}=${nonce}`);
    expect(header).toContain("HttpOnly");
    expect(header).toContain("Secure");
    expect(header).toContain("SameSite=Lax");
    expect(header).toContain("Path=/");

    const request = new Request("https://seed.example/api/auth/social", {
      headers: {
        cookie: `${OAUTH_NONCE_COOKIE_DEV}=${nonce}; ${OAUTH_NONCE_COOKIE_PROD}=${nonce}`,
      },
    });
    expect(readOauthNonceFromRequest(request)).toBe(nonce);
    expect(
      readOauthNonceFromRequest(
        new Request("https://seed.example/api/auth/social", {
          headers: { cookie: `${OAUTH_NONCE_COOKIE_DEV}=${nonce}` },
        }),
      ),
    ).toBeNull();
  });

  it("compares nonces in constant time and rejects a mismatch", () => {
    const nonce = createOauthNonce();
    expect(oauthNonceMatches(nonce, nonce)).toBe(true);
    expect(oauthNonceMatches(nonce, createOauthNonce())).toBe(false);
    expect(oauthNonceMatches(nonce, "nope")).toBe(false);
  });

  it("returns the nonce to the welcome page and sets the cookie", async () => {
    mutableEnv.NODE_ENV = "development";
    const response = await GET();
    expect(response.status).toBe(200);
    const body = (await response.json()) as { nonce: string };
    expect(isOauthNonce(body.nonce)).toBe(true);
    expect(response.headers.get("set-cookie")).toContain(
      `${OAUTH_NONCE_COOKIE_DEV}=${body.nonce}`,
    );
    expect(response.headers.get("cache-control")).toContain("no-store");
  });

  it("clears both nonce cookie names", () => {
    mutableEnv.NODE_ENV = "production";
    expect(oauthNonceClearCookieHeaders()).toEqual([
      "__Host-seedjournal-oauth-nonce=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Secure",
      "seedjournal-oauth-nonce=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Secure",
    ]);
  });
});
