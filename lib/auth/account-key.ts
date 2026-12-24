import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { accountDataKeys } from "@/db/schema";
import {
  base64ToBytes,
  bytesToBase64,
  copyArrayBuffer,
  wipeBytes,
} from "@/lib/crypto/encoding";
import { allowDevAuth } from "./dev-auth";
import { loadMasterWrapKey } from "./wrap-key";

export function accountKeyAadV1(): Uint8Array {
  return new TextEncoder().encode("SeedJournal|account-key|1");
}

export function accountKeyAadV2(accountId: string): Uint8Array {
  return new TextEncoder().encode(`SeedJournal|account-key|2|${accountId}`);
}

function workerEnv(): { ACCOUNT_WRAP_KEY?: string } {
  return env as unknown as { ACCOUNT_WRAP_KEY?: string };
}

function masterWrapKey(): Promise<CryptoKey> {
  return loadMasterWrapKey(workerEnv().ACCOUNT_WRAP_KEY, allowDevAuth());
}

export async function ensureAccountDataKey(accountId: string): Promise<string> {
  const existing = await unwrapAccountDataKey(accountId);
  if (existing) return existing;

  const rawKey = crypto.getRandomValues(new Uint8Array(32));
  const wrapIv = crypto.getRandomValues(new Uint8Array(12));
  const aad = accountKeyAadV2(accountId);
  try {
    const wrappingKey = await masterWrapKey();
    const wrapped = await crypto.subtle.encrypt(
      {
        name: "AES-GCM",
        iv: copyArrayBuffer(wrapIv),
        additionalData: copyArrayBuffer(aad),
        tagLength: 128,
      },
      wrappingKey,
      copyArrayBuffer(rawKey),
    );
    const now = Date.now();
    const db = getDb();
    await db
      .insert(accountDataKeys)
      .values({
        accountId,
        wrapAlgorithm: "AES-256-GCM",
        wrapIv: bytesToBase64(wrapIv),
        wrappedKey: bytesToBase64(new Uint8Array(wrapped)),
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing({ target: accountDataKeys.accountId });
    const stored = await unwrapAccountDataKey(accountId);
    if (!stored) throw new Error("Account data key could not be created.");
    return stored;
  } finally {
    wipeBytes(rawKey);
    wipeBytes(wrapIv);
    wipeBytes(aad);
  }
}

export async function unwrapAccountDataKey(
  accountId: string,
): Promise<string | null> {
  const db = getDb();
  const record = await db.query.accountDataKeys.findFirst({
    where: eq(accountDataKeys.accountId, accountId),
  });
  if (!record) return null;
  const iv = base64ToBytes(record.wrapIv);
  const wrapped = base64ToBytes(record.wrappedKey);
  let raw: Uint8Array | null = null;
  try {
    const wrappingKey = await masterWrapKey();
    const opened = await decryptWrappedAccountKey(
      wrappingKey,
      iv,
      wrapped,
      accountId,
    );
    raw = opened.raw;
    if (opened.version === 1) {
      await rewrapAccountDataKey(accountId, wrappingKey, raw);
    }
    return bytesToBase64(raw);
  } finally {
    wipeBytes(iv);
    wipeBytes(wrapped);
    if (raw) wipeBytes(raw);
  }
}

async function decryptWrappedAccountKey(
  wrappingKey: CryptoKey,
  iv: Uint8Array,
  wrapped: Uint8Array,
  accountId: string,
): Promise<{ raw: Uint8Array; version: 1 | 2 }> {
  const v2 = accountKeyAadV2(accountId);
  try {
    const decrypted = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: copyArrayBuffer(iv),
        additionalData: copyArrayBuffer(v2),
        tagLength: 128,
      },
      wrappingKey,
      copyArrayBuffer(wrapped),
    );
    const raw = new Uint8Array(decrypted);
    if (raw.byteLength !== 32) throw new Error("Invalid account data key.");
    return { raw, version: 2 };
  } catch {
    const v1 = accountKeyAadV1();
    try {
      const decrypted = await crypto.subtle.decrypt(
        {
          name: "AES-GCM",
          iv: copyArrayBuffer(iv),
          additionalData: copyArrayBuffer(v1),
          tagLength: 128,
        },
        wrappingKey,
        copyArrayBuffer(wrapped),
      );
      const raw = new Uint8Array(decrypted);
      if (raw.byteLength !== 32) throw new Error("Invalid account data key.");
      return { raw, version: 1 };
    } finally {
      wipeBytes(v1);
    }
  } finally {
    wipeBytes(v2);
  }
}

async function rewrapAccountDataKey(
  accountId: string,
  wrappingKey: CryptoKey,
  raw: Uint8Array,
): Promise<void> {
  const wrapIv = crypto.getRandomValues(new Uint8Array(12));
  const aad = accountKeyAadV2(accountId);
  try {
    const wrapped = await crypto.subtle.encrypt(
      {
        name: "AES-GCM",
        iv: copyArrayBuffer(wrapIv),
        additionalData: copyArrayBuffer(aad),
        tagLength: 128,
      },
      wrappingKey,
      copyArrayBuffer(raw),
    );
    const db = getDb();
    await db
      .update(accountDataKeys)
      .set({
        wrapIv: bytesToBase64(wrapIv),
        wrappedKey: bytesToBase64(new Uint8Array(wrapped)),
        updatedAt: Date.now(),
      })
      .where(eq(accountDataKeys.accountId, accountId));
  } catch {
    // A failed rewrite must not hide a readable v1 key from this session.
  } finally {
    wipeBytes(wrapIv);
    wipeBytes(aad);
  }
}
