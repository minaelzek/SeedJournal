import type {
  EncryptedEntryEnvelope,
  JournalEntryPayloadV1,
  TreeAlgorithmVersion,
  TreeGrowthEvent,
} from "@/lib/contracts";
import type { ClientVaultMetadata } from "@/lib/crypto";

export const ARCHIVE_SCHEMA_VERSION = 1;

export interface ArchiveEntryEnvelope extends EncryptedEntryEnvelope {
  completionId?: string;
}

export interface ArchiveGrowthEvent extends TreeGrowthEvent {
  sourceCompletionId: string;
}

export interface EncryptedSeedJournalArchive {
  archiveVersion: 3;
  schemaVersion: typeof ARCHIVE_SCHEMA_VERSION;
  accountId: string;
  exportedAt: number;
  tree: {
    rootSeed: string;
    algorithmVersion: TreeAlgorithmVersion;
  };
  vault: ClientVaultMetadata & { revision: number };
  entries: ArchiveEntryEnvelope[];
  growthEvents: ArchiveGrowthEvent[];
}

export function buildEncryptedArchive(
  archive: Omit<
    EncryptedSeedJournalArchive,
    "archiveVersion" | "schemaVersion" | "exportedAt"
  >,
): Blob {
  const payload: EncryptedSeedJournalArchive = {
    archiveVersion: 3,
    schemaVersion: ARCHIVE_SCHEMA_VERSION,
    accountId: archive.accountId,
    exportedAt: Date.now(),
    tree: archive.tree,
    vault: archive.vault,
    entries: archive.entries,
    growthEvents: archive.growthEvents,
  };
  return new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/vnd.seedjournal.encrypted+json",
  });
}

export function buildReadableMarkdown(
  entries: Array<{
    payload: JournalEntryPayloadV1;
    completedAt?: number;
  }>,
): Blob {
  const sections = entries.map(({ payload, completedAt }) => {
    const title = payload.title.replaceAll(/\r?\n/gu, " ").trim() || "Untitled";
    const date = completedAt
      ? new Date(completedAt).toISOString().slice(0, 10)
      : "Draft";
    const lines = [`# ${title}`, "", `*${date}*`, ""];
    if (payload.mood) {
      lines.push(`Mood: ${payload.mood}`, "");
    }
    lines.push(payload.body);
    if (payload.followUp && !payload.followUp.skipped) {
      lines.push(
        "",
        `## ${payload.followUp.renderedText}`,
        "",
        payload.followUp.response,
      );
    }
    if (payload.secondFollowUp && !payload.secondFollowUp.skipped) {
      lines.push(
        "",
        `## ${payload.secondFollowUp.renderedText}`,
        "",
        payload.secondFollowUp.response,
      );
    }
    if (payload.seedInsight.trim()) {
      lines.push("", "## What I want to carry", "", payload.seedInsight);
    }
    return lines.join("\n");
  });
  return new Blob([sections.join("\n\n---\n\n")], {
    type: "text/markdown;charset=utf-8",
  });
}
