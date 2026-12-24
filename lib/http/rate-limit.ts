import { getD1 } from "@/db";

type RateLimitDatabase = Pick<D1Database, "prepare">;

export interface RateLimitRule {
  bucket: string;
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

const AUTH_WINDOW_MS = 60_000;

export function clientAddress(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf.slice(0, 128);
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded.slice(0, 128);
  return "unknown";
}

export function rateLimitRuleForRequest(
  request: Request,
): RateLimitRule | null {
  const url = new URL(request.url);
  const path = url.pathname;
  const ip = clientAddress(request);
  if (path === "/api/auth/preview-session" || path === "/api/auth/social") {
    return {
      bucket: `auth-strict:${path}:${ip}`,
      limit: 8,
      windowMs: AUTH_WINDOW_MS,
    };
  }
  if (path.startsWith("/api/auth/")) {
    return {
      bucket: `auth:${path}:${ip}`,
      limit: 20,
      windowMs: AUTH_WINDOW_MS,
    };
  }
  const mutation =
    request.method !== "GET" &&
    request.method !== "HEAD" &&
    request.method !== "OPTIONS";
  if (
    mutation &&
    (path === "/api/account" ||
      path.startsWith("/api/account/") ||
      path === "/api/entries" ||
      path.startsWith("/api/entries/"))
  ) {
    return {
      bucket: `mutate:${ip}`,
      limit: 60,
      windowMs: AUTH_WINDOW_MS,
    };
  }
  return null;
}

export async function consumeRateLimit(
  rule: RateLimitRule,
  now = Date.now(),
  d1: RateLimitDatabase = getD1(),
): Promise<RateLimitResult> {
  const windowStart = now - rule.windowMs;
  await d1
    .prepare(`DELETE FROM rate_limits WHERE hit_at < ?`)
    .bind(windowStart)
    .run();
  const counted = await d1
    .prepare(
      `SELECT COUNT(*) AS value FROM rate_limits WHERE bucket = ? AND hit_at >= ?`,
    )
    .bind(rule.bucket, windowStart)
    .first<{ value: number }>();
  const used = Number(counted?.value ?? 0);
  if (used >= rule.limit) {
    const oldest = await d1
      .prepare(
        `SELECT MIN(hit_at) AS hit_at FROM rate_limits WHERE bucket = ? AND hit_at >= ?`,
      )
      .bind(rule.bucket, windowStart)
      .first<{ hit_at: number | null }>();
    const retryAfterMs = Math.max(
      1_000,
      (Number(oldest?.hit_at ?? now) + rule.windowMs) - now,
    );
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
      remaining: 0,
    };
  }
  await d1
    .prepare(`INSERT INTO rate_limits (bucket, hit_at) VALUES (?, ?)`)
    .bind(rule.bucket, now)
    .run();
  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, rule.limit - used - 1),
  };
}

export function rateLimitResponse(retryAfterSeconds: number): Response {
  return new Response(
    JSON.stringify({
      error: {
        code: "rate_limited",
        message: "Too many requests. Wait a moment and try again.",
      },
    }),
    {
      status: 429,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "private, no-store",
        "Retry-After": String(retryAfterSeconds),
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
