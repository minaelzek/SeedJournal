import { and, count, eq, isNull } from "drizzle-orm";
import { getD1, getDb } from "@/db";
import { entries } from "@/db/schema";
import { resolveApiAccount } from "@/lib/auth/account";
import { isTreeSeed } from "@/features/garden/pendingTreeSeed";
import type { GrowthKind } from "@/lib/contracts";
import {
  ApiRouteError,
  apiJson,
  assertSafeMutation,
  readJson,
  withApi,
} from "../../_shared/http";
import {
  isSafeTimestamp,
  isUuid,
  parseEnvelope,
  parseUuid,
  requireObject,
} from "../../_shared/validation";

const MAX_RESTORE_BYTES = 2 * 1024 * 1024;
const GROWTH_KINDS = new Set<GrowthKind>([
  "leaf",
  "memory_leaf",
  "memory_bud",
  "memory_blossom",
  "memory_luminous_blossom",
  "twig",
  "branch",
]);
const GROWTH_UNITS = new Set([0, 1, 2, 4, 6]);
const LOCAL_DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const POST = withApi(async (request: Request) => {
  await assertSafeMutation(request);
  const account = await resolveApiAccount();
  const body = requireObject(await readJson<unknown>(request, MAX_RESTORE_BYTES));
  const incomingEntries = Array.isArray(body.entries) ? body.entries : null;
  const incomingEvents = Array.isArray(body.growthEvents)
    ? body.growthEvents
    : null;
  if (!incomingEntries || !incomingEvents) {
    throw new ApiRouteError(
      400,
      "invalid_restore",
      "A restore needs entries and growth events.",
    );
  }
  if (incomingEntries.length > 2000 || incomingEvents.length > 8000) {
    throw new ApiRouteError(
      413,
      "payload_too_large",
      "This backup is too large to restore.",
    );
  }

  const db = getDb();
  const existingCount = await db
    .select({ value: count() })
    .from(entries)
    .where(and(eq(entries.accountId, account.id), isNull(entries.deletedAt)))
    .then((rows) => rows[0]?.value ?? 0);
  if (existingCount > 0) {
    throw new ApiRouteError(
      409,
      "journal_not_empty",
      "Restore is available only when this garden has no entries.",
    );
  }

  const now = Date.now();
  const statements = [];
  const d1 = getD1();

  if (typeof body.treeSeed === "string" && isTreeSeed(body.treeSeed)) {
    statements.push(
      d1
        .prepare(
          `UPDATE accounts SET tree_seed = ?, tree_algorithm_version = ?, updated_at = ?
            WHERE id = ?`,
        )
        .bind(
          body.treeSeed.toLowerCase(),
          body.treeAlgorithmVersion === 1 ? 1 : 2,
          now,
          account.id,
        ),
    );
  }

  for (const raw of incomingEntries) {
    const envelope = parseEnvelope(raw);
    const record = requireObject(raw);
    const completionId =
      envelope.state === "complete"
        ? parseUuid(record.completionId, "completionId")
        : null;
    statements.push(
      d1
        .prepare(
          `INSERT INTO entries (
             id, account_id, state, envelope_version, iv, ciphertext, revision,
             client_created_at, client_updated_at, completed_at, local_day,
             completion_id, created_at, updated_at, deleted_at
           ) VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
        )
        .bind(
          envelope.id,
          account.id,
          envelope.state,
          envelope.iv,
          envelope.ciphertext,
          envelope.revision,
          envelope.clientCreatedAt,
          envelope.clientUpdatedAt,
          envelope.completedAt ?? null,
          envelope.localDay ?? null,
          completionId,
          now,
          now,
        ),
    );
  }

  for (const raw of incomingEvents) {
    const event = parseGrowthEvent(raw);
    statements.push(
      d1
        .prepare(
          `INSERT INTO growth_events (
             id, account_id, sequence, entry_id, source_completion_id,
             occurred_at, local_date, kind, growth_units, seed
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          event.id,
          account.id,
          event.sequence,
          event.entryId,
          event.sourceCompletionId,
          event.occurredAt,
          event.localDate,
          event.kind,
          event.growthUnits,
          event.seed,
        ),
    );
  }

  if (statements.length === 0) {
    return apiJson({ restored: 0 });
  }

  try {
    await d1.batch(statements);
  } catch {
    throw new ApiRouteError(
      409,
      "restore_conflict",
      "The backup could not be restored into this garden.",
    );
  }

  return apiJson({ restored: incomingEntries.length });
});

function parseGrowthEvent(value: unknown): {
  id: string;
  sequence: number;
  entryId: string | null;
  sourceCompletionId: string;
  occurredAt: number;
  localDate: string;
  kind: GrowthKind;
  growthUnits: 0 | 1 | 2 | 4 | 6;
  seed: number;
} {
  const input = requireObject(value, "A growth event is required.");
  let entryId: string | null = null;
  if (
    input.entryId !== null &&
    input.entryId !== undefined &&
    input.entryId !== ""
  ) {
    if (!isUuid(input.entryId)) {
      throw new ApiRouteError(
        400,
        "invalid_restore",
        "A growth event in this backup is invalid.",
      );
    }
    entryId = input.entryId;
  }
  if (
    typeof input.id !== "string" ||
    input.id.length < 8 ||
    input.id.length > 80 ||
    !Number.isSafeInteger(input.sequence) ||
    Number(input.sequence) < 1 ||
    Number(input.sequence) > 1_000_000 ||
    typeof input.sourceCompletionId !== "string" ||
    !isSafeTimestamp(input.occurredAt) ||
    typeof input.localDate !== "string" ||
    !LOCAL_DAY_PATTERN.test(input.localDate) ||
    !GROWTH_KINDS.has(input.kind as GrowthKind) ||
    !GROWTH_UNITS.has(Number(input.growthUnits)) ||
    !Number.isInteger(input.seed) ||
    Number(input.seed) < 0 ||
    Number(input.seed) > 0x7fffffff
  ) {
    throw new ApiRouteError(
      400,
      "invalid_restore",
      "A growth event in this backup is invalid.",
    );
  }
  return {
    id: input.id,
    sequence: Number(input.sequence),
    entryId,
    sourceCompletionId: parseUuid(
      input.sourceCompletionId,
      "sourceCompletionId",
    ),
    occurredAt: Number(input.occurredAt),
    localDate: input.localDate,
    kind: input.kind as GrowthKind,
    growthUnits: Number(input.growthUnits) as 0 | 1 | 2 | 4 | 6,
    seed: Number(input.seed),
  };
}
