import { and, count, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { entries, growthEvents } from "@/db/schema";
import { resolveApiAccount } from "@/lib/auth/account";
import { ensureAccountDataKey } from "@/lib/auth/account-key";
import { PREVIEW_SUBJECT_ID } from "@/lib/auth/preview";
import { apiJson, issueCsrf, withApi } from "../_shared/http";

export const GET = withApi(async (request: Request) => {
  const account = await resolveApiAccount();
  const dataKey = await ensureAccountDataKey(account.id);
  const db = getDb();
  const entryCount = await db
    .select({ value: count() })
    .from(entries)
    .where(and(eq(entries.accountId, account.id), isNull(entries.deletedAt)))
    .then((rows) => rows[0]?.value ?? 0);
  const growthCount = await db
    .select({ value: count() })
    .from(growthEvents)
    .where(eq(growthEvents.accountId, account.id))
    .then((rows) => rows[0]?.value ?? 0);
  const csrf = issueCsrf(request);
  const headers = csrf.setCookie
    ? { "Set-Cookie": csrf.setCookie }
    : undefined;

  return apiJson(
    {
      account: {
        id: account.id,
        treeSeed: account.treeSeed,
        treeAlgorithmVersion: account.treeAlgorithmVersion,
        email: account.email,
        displayName: account.displayName,
      },
      vault: { configured: true, wrap: "session" },
      dataKey,
      journal: { entryCount, growthCount },
      csrfToken: csrf.token,
      preview: account.authSubjectId === PREVIEW_SUBJECT_ID,
    },
    { headers },
  );
});
