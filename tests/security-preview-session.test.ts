import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CSRF_COOKIE,
  CSRF_HEADER,
  issueCsrf,
} from "../app/api/_shared/http";

const workerEnv = vi.hoisted(() => ({
  SEED_JOURNAL_PREVIEW_KEY: undefined as string | undefined,
  GOOGLE_CLIENT_ID: undefined as string | undefined,
  APPLE_CLIENT_ID: undefined as string | undefined,
}));

const accounts = vi.hoisted(() => ({
  upsert: vi.fn(),
}));

vi.mock("cloudflare:workers", () => ({
  env: workerEnv,
}));
vi.mock("@/lib/auth/account", () => ({
  upsertAccountBySubject: accounts.upsert,
}));
vi.mock("@/lib/auth/account-key", () => ({
  ensureAccountDataKey: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({
  createAccountSession: vi.fn(async () => "preview-session-token"),
  rotatePresentedSessions: vi.fn(async () => undefined),
  sessionSetCookieHeader: vi.fn(() => "seedjournal-session=preview-session-token"),
}));

import { POST } from "../app/api/auth/preview-session/route";
import { GET as getProviders } from "../app/api/auth/providers/route";

const PREVIEW_KEY = "preview-garden-key-for-tests";

afterEach(() => {
  accounts.upsert.mockReset();
  workerEnv.SEED_JOURNAL_PREVIEW_KEY = undefined;
  workerEnv.GOOGLE_CLIENT_ID = undefined;
  workerEnv.APPLE_CLIENT_ID = undefined;
});

function previewRequest(previewKey: string): Request {
  const issued = issueCsrf(new Request("https://seed.example/api/auth/csrf"));
  return new Request("https://seed.example/api/auth/preview-session", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://seed.example",
      "sec-fetch-site": "same-origin",
      cookie: `${CSRF_COOKIE}=${issued.token}`,
      [CSRF_HEADER]: issued.token,
    },
    body: JSON.stringify({ previewKey }),
  });
}

describe("preview session", () => {
  it("stays closed when no preview key is configured", async () => {
    const response = await POST(previewRequest(PREVIEW_KEY));
    expect(response.status).toBe(404);
    expect(accounts.upsert).not.toHaveBeenCalled();
  });

  it("rejects a wrong preview key", async () => {
    workerEnv.SEED_JOURNAL_PREVIEW_KEY = PREVIEW_KEY;
    const response = await POST(previewRequest("wrong-preview-garden-key"));
    expect(response.status).toBe(401);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("invalid_preview_key");
    expect(accounts.upsert).not.toHaveBeenCalled();
  });

  it("opens the shared test garden for the configured key", async () => {
    workerEnv.SEED_JOURNAL_PREVIEW_KEY = PREVIEW_KEY;
    accounts.upsert.mockResolvedValue({
      id: "preview-account",
      email: "preview@seedjournal.invalid",
      displayName: "Test gardener",
    });

    const response = await POST(previewRequest(PREVIEW_KEY));
    expect(response.status).toBe(200);
    expect(accounts.upsert).toHaveBeenCalledWith({
      authSubjectId: "preview-gardener",
      email: "preview@seedjournal.invalid",
      displayName: "Test gardener",
    });
    expect(response.headers.get("set-cookie")).toContain(
      "seedjournal-session=preview-session-token",
    );
  });

  it("advertises the test garden only when the preview key is configured", async () => {
    const closed = await getProviders(
      new Request("http://127.0.0.1/api/auth/providers"),
    );
    expect(await closed.json()).toMatchObject({ previewGarden: false });

    workerEnv.SEED_JOURNAL_PREVIEW_KEY = PREVIEW_KEY;
    const open = await getProviders(
      new Request("http://127.0.0.1/api/auth/providers"),
    );
    expect(await open.json()).toMatchObject({ previewGarden: true });
  });
});
