import { getD1 } from "@/db";
import { apiJson, withApi } from "../_shared/http";

async function healthResponse(request: Request): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return apiJson({ ok: false, database: "down" }, { status: 405 });
  }
  try {
    await getD1().prepare("SELECT 1 AS ok").first();
  } catch {
    const response = apiJson(
      { ok: false, database: "down" },
      { status: 503 },
    );
    return request.method === "HEAD"
      ? new Response(null, { status: 503, headers: response.headers })
      : response;
  }
  const response = apiJson({ ok: true, database: "up" });
  return request.method === "HEAD"
    ? new Response(null, { status: 200, headers: response.headers })
    : response;
}

export const GET = withApi(healthResponse);
export const HEAD = withApi(healthResponse);
