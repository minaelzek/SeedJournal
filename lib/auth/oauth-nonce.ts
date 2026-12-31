import { readCookieValue } from "./session-cookie";

export const OAUTH_NONCE_COOKIE_PROD = "__Host-seedjournal-oauth-nonce";
export const OAUTH_NONCE_COOKIE_DEV = "seedjournal-oauth-nonce";
export const OAUTH_NONCE_TTL_SEC = 10 * 60;

export function oauthNonceCookieName(): string {
  return process.env.NODE_ENV === "production"
    ? OAUTH_NONCE_COOKIE_PROD
    : OAUTH_NONCE_COOKIE_DEV;
}

export function createOauthNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/u, "");
}

export function isOauthNonce(value: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(value);
}

export function oauthNonceSetCookieHeader(nonce: string): string {
  const secure = process.env.NODE_ENV === "production";
  const parts = [
    `${oauthNonceCookieName()}=${nonce}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${OAUTH_NONCE_TTL_SEC}`,
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function oauthNonceClearCookieHeaders(): string[] {
  const secureDevCookie = process.env.NODE_ENV === "production";
  return [
    clearOauthNonceCookie(OAUTH_NONCE_COOKIE_PROD, true),
    clearOauthNonceCookie(OAUTH_NONCE_COOKIE_DEV, secureDevCookie),
  ];
}

export function readOauthNonceFromRequest(request: Request): string | null {
  const header = request.headers.get("cookie");
  const hostNonce = readCookieValue(header, OAUTH_NONCE_COOKIE_PROD);
  if (hostNonce && isOauthNonce(hostNonce)) return hostNonce;
  if (process.env.NODE_ENV === "production") return null;
  const devNonce = readCookieValue(header, OAUTH_NONCE_COOKIE_DEV);
  if (devNonce && isOauthNonce(devNonce)) return devNonce;
  return null;
}

export function oauthNonceMatches(
  expected: string,
  actual: unknown,
): boolean {
  if (typeof actual !== "string" || !isOauthNonce(expected)) return false;
  if (!isOauthNonce(actual)) return false;
  return timingSafeEqual(expected, actual);
}

function clearOauthNonceCookie(name: string, secure: boolean): string {
  const parts = [
    `${name}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

function timingSafeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}
