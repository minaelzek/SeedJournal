import { webcrypto } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const crypto = webcrypto;
const ACCOUNT_ID = "607e2179-6007-4ec8-863d-0fae83c07b24";
const ENTRY_ID = "c303a753-78ab-4e39-bf68-b9651393c635";
const REVISION = 1;
const KEY_BYTES = Uint8Array.from({ length: 32 }, (_, index) => index + 1);
const IV = Uint8Array.from({ length: 12 }, (_, index) => 20 + index);

const payload = {
  version: 1,
  kind: "entry",
  title: "Golden fixture evening",
  prompt: {
    id: "moment-1",
    libraryVersion: "1",
    category: "moment",
    renderedText: "What stayed with you today?",
  },
  body: "Existing journals must keep decrypting with the v1 entry AAD.",
  threads: ["calm"],
  tags: ["golden"],
  seedInsight: "Keep the AAD stable.",
  ritual: {
    conciseBodyOverride: false,
    conciseFollowUpOverride: false,
  },
};

function bytesToBase64(bytes) {
  return Buffer.from(bytes).toString("base64");
}

const aad = new TextEncoder().encode(
  `SeedJournal|entry|1|${ACCOUNT_ID}|${ENTRY_ID}|${REVISION}`,
);
const key = await crypto.subtle.importKey(
  "raw",
  KEY_BYTES,
  { name: "AES-GCM", length: 256 },
  false,
  ["encrypt", "decrypt"],
);
const ciphertext = await crypto.subtle.encrypt(
  {
    name: "AES-GCM",
    iv: IV,
    additionalData: aad,
    tagLength: 128,
  },
  key,
  new TextEncoder().encode(JSON.stringify(payload)),
);

const fixture = {
  description:
    "AES-GCM golden envelope for SeedJournal|entry|1|{accountId}|{entryId}|{revision}. Do not regenerate unless the AAD format changes.",
  aad: `SeedJournal|entry|1|${ACCOUNT_ID}|${ENTRY_ID}|${REVISION}`,
  accountId: ACCOUNT_ID,
  rawKeyBase64: bytesToBase64(KEY_BYTES),
  payload,
  envelope: {
    id: ENTRY_ID,
    state: "draft",
    envelopeVersion: 1,
    iv: bytesToBase64(IV),
    ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
    revision: REVISION,
    clientCreatedAt: 1_725_000_000_000,
    clientUpdatedAt: 1_725_000_000_000,
  },
};

const out = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../tests/fixtures/entry-aad-golden.json",
);
await writeFile(out, `${JSON.stringify(fixture, null, 2)}\n`, "utf8");
console.log(`Wrote ${out}`);
