/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";
import { isDatabaseFailure } from "../db/errors";
import {
  apiNotFoundResponse,
  shouldReplaceApiHtmlNotFound,
} from "../lib/http/api-not-found";
import { withStaticAssetCache } from "../lib/http/asset-cache";
import {
  isStaticAssetPath,
  withAssetContentType,
} from "../lib/http/asset-content-type";
import {
  shouldStripFontPreloadHeaders,
  stripFontPreloadHeaders,
} from "../lib/http/font-preload-headers";
import { withPublicDocumentCache } from "../lib/http/public-cache";
import {
  consumeRateLimit,
  rateLimitResponse,
  rateLimitRuleForRequest,
} from "../lib/http/rate-limit";
import {
  logRequest,
  logWorkerFailure,
  requestWithId,
  resolveRequestId,
  withRequestId,
} from "../lib/http/request-logging";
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
    const started = Date.now();
    const requestId = resolveRequestId(request);
    const url = new URL(request.url);
    try {
      const response = await handleRequest(request, env, ctx, requestId);
      const finished = withRequestId(response, requestId);
      if (shouldLogRequest(url.pathname, finished.status)) {
        logRequest({
          requestId,
          method: request.method,
          path: url.pathname,
          status: finished.status,
          durationMs: Date.now() - started,
        });
      }
      return finished;
    } catch (error) {
      logWorkerFailure(requestId, request, error);
      const failed = workerErrorResponse(error, requestId);
      logRequest({
        requestId,
        method: request.method,
        path: url.pathname,
        status: failed.status,
        durationMs: Date.now() - started,
      });
      return failed;
    }
  },
};

function shouldLogRequest(pathname: string, status: number): boolean {
  if (status >= 400) return true;
  if (pathname.startsWith("/assets/")) return false;
  return true;
}

async function handleRequest(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  requestId: string,
): Promise<Response> {
  const url = new URL(request.url);
  const nonce = createCspNonce();

  if (url.pathname === "/healthz") {
    return finalizeResponse(await healthzResponse(env), request, nonce);
  }

  // app/manifest.ts is served by vinext at /manifest.webmanifest. The
  // production build does not copy that route into dist/client, so ASSETS
  // would 404 on a clean Cloudflare Workers deploy.
  if (isStaticAssetPath(url.pathname) && env.ASSETS) {
    const assetRequest =
      url.pathname === "/offline"
        ? new Request(new URL("/offline.html", request.url), request)
        : request;
    const asset = await env.ASSETS.fetch(assetRequest);
    const servedPath =
      url.pathname === "/offline" ? "/offline.html" : url.pathname;
    return finalizeResponse(
      withStaticAssetCache(withAssetContentType(asset, servedPath), url.pathname),
      request,
      nonce,
    );
  }

  const limited = await enforceRateLimit(request, env);
  if (limited) return finalizeResponse(limited, request, nonce);

  const identified = requestWithId(request, requestId);
  const nonceRequest = requestWithCspNonce(identified, nonce);
  const response =
    url.pathname === "/_vinext/image"
      ? await optimizeImage(nonceRequest, env)
      : await handler.fetch(nonceRequest, env, ctx);
  const normalized = shouldReplaceApiHtmlNotFound(request, response)
    ? apiNotFoundResponse()
    : response;
  return finalizeResponse(normalized, request, nonce);
}

async function healthzResponse(env: Env): Promise<Response> {
  if (!env.DB) {
    return jsonHealth({ ok: false, database: "down" }, 503);
  }
  try {
    await env.DB.prepare("SELECT 1 AS ok").first();
    return jsonHealth({ ok: true, database: "up" }, 200);
  } catch {
    return jsonHealth({ ok: false, database: "down" }, 503);
  }
}

function jsonHealth(
  body: { ok: boolean; database: "up" | "down" },
  status: number,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "private, no-store",
    },
  });
}

function workerErrorResponse(error: unknown, requestId: string): Response {
  const database = isDatabaseFailure(error);
  return new Response(
    JSON.stringify({
      error: {
        code: database ? "database_unavailable" : "internal_error",
        message: "The request could not be completed.",
      },
      requestId,
    }),
    {
      status: database ? 503 : 500,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "private, no-store",
        "X-Request-ID": requestId,
      },
    },
  );
}

function finalizeResponse(
  response: Response,
  request: Request,
  nonce: string,
): Response {
  const secured = applySecurityHeaders(response, request, nonce);
  const cached = withPublicDocumentCache(request, secured);
  if (
    shouldStripFontPreloadHeaders({
      status: cached.status,
      contentType: cached.headers.get("content-type"),
    })
  ) {
    return stripFontPreloadHeaders(cached);
  }
  return cached;
}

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
