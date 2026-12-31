export const REQUEST_ID_HEADER = "X-Request-ID";

const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{8,128}$/;

export function resolveRequestId(request: Request): string {
  const incoming = request.headers.get(REQUEST_ID_HEADER)?.trim();
  if (incoming && REQUEST_ID_PATTERN.test(incoming)) return incoming;
  return crypto.randomUUID();
}

export function requestWithId(request: Request, requestId: string): Request {
  const headers = new Headers(request.headers);
  headers.set(REQUEST_ID_HEADER, requestId);
  return new Request(request, { headers });
}

export function withRequestId(response: Response, requestId: string): Response {
  const headers = new Headers(response.headers);
  headers.set(REQUEST_ID_HEADER, requestId);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function logRequest(record: {
  requestId: string;
  method: string;
  path: string;
  status: number;
  durationMs: number;
}): void {
  const payload = {
    event: "request",
    requestId: record.requestId,
    method: record.method,
    path: record.path,
    status: record.status,
    durationMs: record.durationMs,
  };
  if (record.status >= 500) {
    console.error(JSON.stringify(payload));
    return;
  }
  console.log(JSON.stringify(payload));
}

export function logWorkerFailure(
  requestId: string,
  request: Request,
  error: unknown,
): void {
  console.error(
    JSON.stringify({
      event: "worker_error",
      requestId,
      method: request.method,
      path: new URL(request.url).pathname,
      errorName: error instanceof Error ? error.name : "UnknownError",
    }),
  );
}
