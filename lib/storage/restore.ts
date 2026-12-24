import type { JournalEntryPayloadV1 } from "@/lib/contracts";
import {
  decryptEntryPayload,
  encryptEntryPayload,
  unlockVault,
} from "@/lib/crypto";
import { importVaultKeyFromBase64 } from "@/lib/crypto/vault";
import {
  ARCHIVE_SCHEMA_VERSION,
  type ArchiveEntryEnvelope,
  type ArchiveGrowthEvent,
  type EncryptedSeedJournalArchive,
} from "./export";

const MAX_ARCHIVE_BYTES = 2 * 1024 * 1024;
const MAX_ARCHIVE_ENTRIES = 2_000;

export interface OpenedArchiveEntry {
  envelope: ArchiveEntryEnvelope;
  payload: JournalEntryPayloadV1;
}

export interface OpenedArchive {
  accountId: string;
  tree: EncryptedSeedJournalArchive["tree"];
  entries: OpenedArchiveEntry[];
  growthEvents: ArchiveGrowthEvent[];
}

export interface RestoredJournalPayload {
  tree: EncryptedSeedJournalArchive["tree"];
  entries: ArchiveEntryEnvelope[];
  growthEvents: ArchiveGrowthEvent[];
}

export function parseEncryptedArchive(raw: string): EncryptedSeedJournalArchive {
  if (raw.length > MAX_ARCHIVE_BYTES) {
    throw new Error("This backup file is too large.");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    throw new Error("This backup file is not a Seed Journal archive.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("This backup file is not a Seed Journal archive.");
  }
  const archive = parsed as Partial<EncryptedSeedJournalArchive>;
  if (
    archive.archiveVersion !== 3 ||
    archive.schemaVersion !== ARCHIVE_SCHEMA_VERSION ||
    typeof archive.accountId !== "string" ||
    archive.accountId.length < 8 ||
    !archive.vault ||
    !Array.isArray(archive.entries) ||
    !Array.isArray(archive.growthEvents) ||
    !archive.tree ||
    typeof archive.tree.rootSeed !== "string"
  ) {
    throw new Error(
      "This backup is missing the account binding needed to restore it.",
    );
  }
  if (archive.entries.length > MAX_ARCHIVE_ENTRIES) {
    throw new Error("This backup contains too many entries.");
  }
  return archive as EncryptedSeedJournalArchive;
}

export async function openEncryptedArchive(
  archive: EncryptedSeedJournalArchive,
  passphrase: string,
): Promise<OpenedArchive> {
  const vaultKey = await unlockVault(archive.vault, passphrase);
  const entries: OpenedArchiveEntry[] = [];
  for (const envelope of archive.entries) {
    const payload = await decryptEntryPayload(
      vaultKey,
      archive.accountId,
      envelope,
    );
    entries.push({ envelope, payload });
  }
  return {
    accountId: archive.accountId,
    tree: archive.tree,
    entries,
    growthEvents: archive.growthEvents,
  };
}

export async function reencryptOpenedArchive(
  opened: OpenedArchive,
  currentAccountId: string,
  currentDataKeyBase64: string,
): Promise<RestoredJournalPayload> {
  const currentKey = await importVaultKeyFromBase64(currentDataKeyBase64);
  const entries: ArchiveEntryEnvelope[] = [];
  for (const item of opened.entries) {
    const envelope = await encryptEntryPayload(
      currentKey,
      currentAccountId,
      item.payload,
      {
        id: item.envelope.id,
        state: item.envelope.state,
        revision: item.envelope.revision,
        clientCreatedAt: item.envelope.clientCreatedAt,
        clientUpdatedAt: item.envelope.clientUpdatedAt,
        ...(item.envelope.completedAt === undefined
          ? {}
          : { completedAt: item.envelope.completedAt }),
        ...(item.envelope.localDay === undefined
          ? {}
          : { localDay: item.envelope.localDay }),
      },
    );
    entries.push({
      ...envelope,
      ...(item.envelope.completionId
        ? { completionId: item.envelope.completionId }
        : item.payload.growth?.completionId
          ? { completionId: item.payload.growth.completionId }
          : {}),
    });
  }
  return {
    tree: opened.tree,
    entries,
    growthEvents: opened.growthEvents,
  };
}

export async function restoreEncryptedArchive(input: {
  raw: string;
  passphrase: string;
  currentAccountId: string;
  currentDataKey: string;
}): Promise<RestoredJournalPayload> {
  const archive = parseEncryptedArchive(input.raw);
  const opened = await openEncryptedArchive(archive, input.passphrase);
  return reencryptOpenedArchive(
    opened,
    input.currentAccountId,
    input.currentDataKey,
  );
}
