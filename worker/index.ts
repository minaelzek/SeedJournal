/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";
import {
  apiNotFoundResponse,
  shouldReplaceApiHtmlNotFound,
} from "../lib/http/api-not-found";
import {
  isStaticAssetPath,
  withAssetContentType,
} from "../lib/http/asset-content-type";
import {
  consumeRateLimit,
  rateLimitResponse,
  rateLimitRuleForRequest,
} from "../lib/http/rate-limit";
import {
  applySecurityHeaders,
  createCspNonce,
  requestWithCspNonce,
} from "../lib/http/security-headers";

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const nonce = createCspNonce();
    if (isStaticAssetPath(url.pathname) && env.ASSETS) {
      const asset = await env.ASSETS.fetch(request);
      return applySecurityHeaders(
        withAssetContentType(asset, url.pathname),
        request,
        nonce,
      );
    }

    const limited = await enforceRateLimit(request, env);
    if (limited) return applySecurityHeaders(limited, request, nonce);

    const nonceRequest = requestWithCspNonce(request, nonce);
    const response =
      url.pathname === "/_vinext/image"
        ? await optimizeImage(nonceRequest, env)
        : await handler.fetch(nonceRequest, env, ctx);
    const normalized = shouldReplaceApiHtmlNotFound(request, response)
      ? apiNotFoundResponse()
      : response;
    return applySecurityHeaders(normalized, request, nonce);
  },
};

async function enforceRateLimit(
  request: Request,
  env: Env,
): Promise<Response | null> {
  const rule = rateLimitRuleForRequest(request);
  if (!rule) return null;
  if (!env.DB) {
    return new Response(
      JSON.stringify({
        error: {
          code: "rate_limit_unavailable",
          message: "The request could not be completed.",
        },
      }),
      {
        status: 503,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "private, no-store",
        },
      },
    );
  }
  try {
    const result = await consumeRateLimit(rule, Date.now(), env.DB);
    if (!result.allowed) return rateLimitResponse(result.retryAfterSeconds);
    return null;
  } catch {
    return new Response(
      JSON.stringify({
        error: {
          code: "rate_limit_unavailable",
          message: "The request could not be completed.",
        },
      }),
      {
        status: 503,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "private, no-store",
        },
      },
    );
  }
}

function optimizeImage(request: Request, env: Env): Promise<Response> {
  const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
  return handleImageOptimization(request, {
    fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
    transformImage: async (body, { width, format, quality }) => {
      const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
      return result.response();
    },
  }, allowedWidths);
}

export default worker;
