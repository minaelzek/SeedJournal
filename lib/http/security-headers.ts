import { strictTransportSecurityForHost } from "./request-origin";

// Production source of truth is worker applySecurityHeaders. next.config.ts
// mirrors the static fallback; Cloudflare applies the per-request nonce policy.
// vinext reads the nonce from the request Content-Security-Policy header and
// stamps inline bootstrap scripts. style-src keeps 'unsafe-inline' because the
// Google sign-in button injects styles that are not nonce-aware.
// worker-src allows blob: so the garden can start a WebGL worker if needed.

export const PERMISSIONS_POLICY =
  "accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(self), midi=(), payment=(), usb=(), browsing-topics=()";

export function contentSecurityPolicy(nonce?: string): string {
  const scriptSrc = nonce
    ? `'self' 'nonce-${nonce}' https://accounts.google.com https://appleid.cdn-apple.com`
    : `'self' https://accounts.google.com https://appleid.cdn-apple.com`;
  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline' https://accounts.google.com",
    "connect-src 'self' https://accounts.google.com https://appleid.apple.com",
    "img-src 'self' data: blob: https://*.googleusercontent.com",
    "font-src 'self'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "media-src 'none'",
    "frame-src https://accounts.google.com https://appleid.apple.com",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

export const CONTENT_SECURITY_POLICY = contentSecurityPolicy();

export function securityHeadersForNonce(
  nonce?: string,
): ReadonlyArray<{ key: string; value: string }> {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(nonce) },
    { key: "Referrer-Policy", value: "no-referrer" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Permissions-Policy", value: PERMISSIONS_POLICY },
    // same-origin-allow-popups keeps Google and Apple sign-in popups working.
    { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  ];
}

export const SECURITY_HEADERS = securityHeadersForNonce();

export function createCspNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/u, "");
}

export function requestWithCspNonce(request: Request, nonce: string): Request {
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", contentSecurityPolicy(nonce));
  return new Request(request, { headers });
}

export function applySecurityHeaders(
  response: Response,
  request: Request,
  nonce?: string,
): Response {
  const headers = copyResponseHeaders(response.headers);
  const keepImageSandbox =
    new URL(request.url).pathname === "/_vinext/image" &&
    headers.get("Content-Security-Policy")?.includes("sandbox") === true;
  for (const header of securityHeadersForNonce(nonce)) {
    // Document CSP allows a nonce; keep the image endpoint's sandbox policy.
    if (header.key === "Content-Security-Policy" && keepImageSandbox) continue;
    headers.set(header.key, header.value);
  }

  const requestUrl = new URL(request.url);
  if (requestUrl.protocol === "https:") {
    headers.set(
      "Strict-Transport-Security",
      strictTransportSecurityForHost(requestUrl.hostname),
    );
  } else {
    headers.delete("Strict-Transport-Security");
  }

  if (isWorkersDevNoIndexHost(requestUrl.hostname)) {
    headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  const status = response.status;
  const nullBody =
    status === 101 || status === 204 || status === 205 || status === 304;
  return new Response(nullBody ? null : response.body, {
    status,
    statusText: response.statusText,
    headers,
  });
}

function isWorkersDevNoIndexHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.$/u, "");
  return host === "workers.dev" || host.endsWith(".workers.dev");
}

function copyResponseHeaders(source: Headers): Headers {
  const headers = new Headers();
  source.forEach((value, key) => {
    if (key === "set-cookie") return;
    headers.set(key, value);
  });
  for (const cookie of source.getSetCookie()) {
    headers.append("Set-Cookie", cookie);
  }
  return headers;
}
