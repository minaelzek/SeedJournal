import { upsertAccountBySubject } from "@/lib/auth/account";
import { ensureAccountDataKey } from "@/lib/auth/account-key";
import {
  PREVIEW_DISPLAY_NAME,
  PREVIEW_EMAIL,
  PREVIEW_SUBJECT_ID,
  previewGardenEnabled,
  previewKeyMatches,
} from "@/lib/auth/preview";
import {
  createAccountSession,
  rotatePresentedSessions,
  sessionSetCookieHeader,
} from "@/lib/auth/session";
import {
  ApiRouteError,
  apiJson,
  assertSafeMutation,
  readJson,
  withApi,
} from "../../_shared/http";
import { requireObject } from "../../_shared/validation";

export const POST = withApi(async (request: Request) => {
  await assertSafeMutation(request);
  if (!previewGardenEnabled()) {
    throw new ApiRouteError(
      404,
      "not_found",
      "This sign-in path is not available.",
    );
  }

  const body = requireObject(await readJson<unknown>(request));
  const previewKey =
    typeof body.previewKey === "string" ? body.previewKey.trim() : "";
  if (
    !previewKey ||
    previewKey.length > 256 ||
    !(await previewKeyMatches(previewKey))
  ) {
    throw new ApiRouteError(
      401,
      "invalid_preview_key",
      "That test garden key was not accepted.",
    );
  }

  const account = await upsertAccountBySubject({
    authSubjectId: PREVIEW_SUBJECT_ID,
    email: PREVIEW_EMAIL,
    displayName: PREVIEW_DISPLAY_NAME,
  });
  await ensureAccountDataKey(account.id);
  await rotatePresentedSessions(request);
  const token = await createAccountSession(account.id);
  return apiJson(
    {
      account: {
        id: account.id,
        email: account.email,
        displayName: account.displayName,
      },
    },
    {
      headers: {
        "Set-Cookie": sessionSetCookieHeader(token),
      },
    },
  );
});
