import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

interface Hit {
  bucket: string;
  hitAt: number;
}

const hits = vi.hoisted(() => [] as Hit[]);

vi.mock("cloudflare:workers", () => ({
  env: {},
}));
vi.mock("@/db", () => ({
  getD1: () => ({
    prepare(sql: string) {
      return {
        bind(...args: unknown[]) {
          return {
            async run() {
              if (sql.startsWith("DELETE")) {
                const cutoff = Number(args[0]);
                for (let index = hits.length - 1; index >= 0; index -= 1) {
                  if ((hits[index]?.hitAt ?? 0) < cutoff) hits.splice(index, 1);
                }
                return { meta: { changes: 1 } };
              }
              if (sql.includes("INSERT") && sql.includes("SELECT")) {
                const bucket = String(args[0]);
                const hitAt = Number(args[1]);
                const windowStart = Number(args[3]);
                const limit = Number(args[4]);
                const used = hits.filter(
                  (hit) => hit.bucket === bucket && hit.hitAt >= windowStart,
                ).length;
                if (used >= limit) return { meta: { changes: 0 } };
                hits.push({ bucket, hitAt });
                return { meta: { changes: 1 } };
              }
              hits.push({ bucket: String(args[0]), hitAt: Number(args[1]) });
              return { meta: { changes: 1 } };
            },
            async first<T>() {
              if (sql.includes("COUNT")) {
                const bucket = String(args[0]);
                const windowStart = Number(args[1]);
                const value = hits.filter(
                  (hit) => hit.bucket === bucket && hit.hitAt >= windowStart,
                ).length;
                return { value } as T;
              }
              const bucket = String(args[0]);
              const windowStart = Number(args[1]);
              const matching = hits
                .filter((hit) => hit.bucket === bucket && hit.hitAt >= windowStart)
                .map((hit) => hit.hitAt);
              return { hit_at: matching.length ? Math.min(...matching) : null } as T;
            },
          };
        },
      };
    },
  }),
}));

import {
  consumeRateLimit,
  rateLimitResponse,
  rateLimitRuleForRequest,
} from "../lib/http/rate-limit";

beforeEach(() => {
  hits.length = 0;
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-24T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("D1-backed rate limiting", () => {
  it("uses a strict bucket for preview and social sign-in", () => {
    const preview = rateLimitRuleForRequest(
      new Request("https://seed.example/api/auth/preview-session", {
        method: "POST",
        headers: { "cf-connecting-ip": "203.0.113.10" },
      }),
    );
    expect(preview).toMatchObject({ limit: 8, windowMs: 60_000 });
    const health = rateLimitRuleForRequest(
      new Request("https://seed.example/api/health"),
    );
    expect(health).toBeNull();
    const nonce = rateLimitRuleForRequest(
      new Request("https://seed.example/api/auth/nonce"),
    );
    expect(nonce).toMatchObject({ limit: 20, windowMs: 60_000 });
    const vault = rateLimitRuleForRequest(
      new Request("https://seed.example/api/vault", { method: "PUT" }),
    );
    expect(vault).toMatchObject({ bucket: "mutate:unknown", limit: 60 });
  });

  it("allows traffic under the limit and returns 429 with Retry-After after it", async () => {
    const rule = {
      bucket: "auth-strict:/api/auth/social:203.0.113.10",
      limit: 2,
      windowMs: 60_000,
    };
    const d1 = (await import("../db")).getD1();
    await expect(consumeRateLimit(rule, Date.now(), d1)).resolves.toMatchObject({
      allowed: true,
    });
    await expect(consumeRateLimit(rule, Date.now(), d1)).resolves.toMatchObject({
      allowed: true,
    });
    const blocked = await consumeRateLimit(rule, Date.now(), d1);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    const response = rateLimitResponse(blocked.retryAfterSeconds);
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe(
      String(blocked.retryAfterSeconds),
    );
    expect(response.headers.get("cache-control")).toContain("no-store");
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "rate_limited" },
    });
  });
});
